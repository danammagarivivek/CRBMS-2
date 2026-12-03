package com.crbms.modules.booking.service;

import com.crbms.common.exception.BadRequestException;
import com.crbms.common.exception.ConflictException;
import com.crbms.common.exception.ResourceNotFoundException;
import com.crbms.common.exception.ResourceUnderMaintenanceException;
import com.crbms.common.response.PageResponse;
import com.crbms.modules.auditlog.service.AuditLogService;
import com.crbms.modules.booking.domain.Booking;
import com.crbms.modules.booking.domain.BookingStatus;
import com.crbms.modules.booking.dto.BookingDto;
import com.crbms.modules.booking.dto.CreateBookingRequest;
import com.crbms.modules.booking.repository.BookingRepository;
import com.crbms.modules.maintenance.domain.Maintenance;
import com.crbms.modules.maintenance.repository.MaintenanceRepository;
import com.crbms.modules.notification.domain.NotificationType;
import com.crbms.modules.notification.service.NotificationService;
import com.crbms.modules.resource.domain.Resource;
import com.crbms.modules.resource.domain.ResourceStatus;
import com.crbms.modules.resource.repository.ResourceRepository;
import com.crbms.modules.user.domain.Role;
import com.crbms.modules.user.domain.User;
import com.crbms.modules.user.repository.UserRepository;
import com.crbms.modules.waitlist.service.WaitlistService;
import com.crbms.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingService {

    private final BookingRepository bookingRepository;
    private final ResourceRepository resourceRepository;
    private final UserRepository userRepository;
    private final MaintenanceRepository maintenanceRepository;
    private final NotificationService notificationService;
    private final WaitlistService waitlistService;
    private final AuditLogService auditLogService;

    @Transactional
    public BookingDto createBooking(CreateBookingRequest request, UserPrincipal currentUser) {
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Resource resource = resourceRepository.findById(request.getResourceId())
                .filter(r -> !r.getIsDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found with id: " + request.getResourceId()));

        if (resource.getStatus() == ResourceStatus.DECOMMISSIONED) {
            throw new BadRequestException("Resource is decommissioned and cannot be booked");
        }

        if (request.getStartTime().isAfter(request.getEndTime()) || request.getStartTime().isEqual(request.getEndTime())) {
            throw new BadRequestException("Start time must be strictly before end time");
        }

        // 1. Conflict Check: Maintenance Windows (SRS FR-05)
        List<Maintenance> maintenanceConflicts = maintenanceRepository.findConflictingMaintenance(resource.getId(), request.getStartTime(), request.getEndTime());
        if (!maintenanceConflicts.isEmpty()) {
            throw new ResourceUnderMaintenanceException("Resource is under scheduled maintenance during the requested time slot");
        }

        // 2. Conflict Check: Overlapping Bookings (Double Booking Prevention FIFO, SRS FR-05)
        List<Booking> bookingConflicts = bookingRepository.findConflictingBookings(resource.getId(), request.getStartTime(), request.getEndTime());
        if (!bookingConflicts.isEmpty()) {
            throw new ConflictException("Time slot conflict: Resource is already booked for the selected time slot");
        }

        boolean isApprover = currentUser.getRole().equals("ADMIN") || currentUser.getRole().equals("RESOURCE_MANAGER");
        BookingStatus status = (resource.getRequiresApproval() && !isApprover) ? BookingStatus.PENDING_APPROVAL : BookingStatus.CONFIRMED;
        String reference = "BK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        Booking booking = Booking.builder()
                .bookingReference(reference)
                .user(user)
                .resource(resource)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .purpose(request.getPurpose())
                .status(status)
                .isRecurring(request.getIsRecurring() != null && request.getIsRecurring())
                .build();

        booking = bookingRepository.save(booking);

        // Audit & Notifications
        auditLogService.logAction(user.getId(), user.getEmail(), "CREATE_BOOKING", "Booking", booking.getId(), "Created booking " + reference, null);
        
        String notifMsg = status == BookingStatus.CONFIRMED 
                ? "Your booking for " + resource.getName() + " (" + reference + ") is confirmed." 
                : "Your booking for " + resource.getName() + " (" + reference + ") is pending manager approval.";
        notificationService.sendNotification(user, booking, "Booking Submitted", notifMsg, NotificationType.CONFIRMATION);

        return mapToDto(booking);
    }

    @Transactional
    public List<BookingDto> createRecurringBookings(CreateBookingRequest request, UserPrincipal currentUser) {
        if (request.getRecurrencePattern() == null || request.getRecurrenceEndDate() == null) {
            throw new BadRequestException("Recurrence pattern and end date are required for recurring bookings");
        }

        List<BookingDto> createdBookings = new ArrayList<>();
        String groupId = UUID.randomUUID().toString();
        LocalDateTime currentStart = request.getStartTime();
        LocalDateTime currentEnd = request.getEndTime();

        while (currentStart.isBefore(request.getRecurrenceEndDate()) || currentStart.isEqual(request.getRecurrenceEndDate())) {
            CreateBookingRequest singleReq = new CreateBookingRequest();
            singleReq.setResourceId(request.getResourceId());
            singleReq.setStartTime(currentStart);
            singleReq.setEndTime(currentEnd);
            singleReq.setPurpose(request.getPurpose() + " (Recurring)");
            singleReq.setIsRecurring(true);

            try {
                BookingDto created = createBooking(singleReq, currentUser);
                // Attach recurring group ID
                Booking entity = bookingRepository.findById(created.getId()).orElseThrow();
                entity.setRecurringGroupId(groupId);
                bookingRepository.save(entity);
                created.setRecurringGroupId(groupId);
                createdBookings.add(created);
            } catch (Exception ex) {
                log.info("Skipped conflicting occurrence on date: {}", currentStart);
            }

            if ("DAILY".equalsIgnoreCase(request.getRecurrencePattern())) {
                currentStart = currentStart.plusDays(1);
                currentEnd = currentEnd.plusDays(1);
            } else if ("WEEKLY".equalsIgnoreCase(request.getRecurrencePattern())) {
                currentStart = currentStart.plusWeeks(1);
                currentEnd = currentEnd.plusWeeks(1);
            } else if ("MONTHLY".equalsIgnoreCase(request.getRecurrencePattern())) {
                currentStart = currentStart.plusMonths(1);
                currentEnd = currentEnd.plusMonths(1);
            } else {
                break;
            }
        }

        return createdBookings;
    }

    @Transactional
    public BookingDto checkIn(Long bookingId, UserPrincipal currentUser) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + bookingId));

        if (!booking.getUser().getId().equals(currentUser.getId()) && !currentUser.getRole().equals("ADMIN")) {
            throw new BadRequestException("Only the booking owner or Admin can perform check-in");
        }

        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new BadRequestException("Only confirmed bookings can be checked in. Current status: " + booking.getStatus());
        }

        booking.setStatus(BookingStatus.CHECKED_IN);
        booking.setCheckedInAt(LocalDateTime.now());
        booking = bookingRepository.save(booking);

        auditLogService.logAction(currentUser.getId(), currentUser.getEmail(), "CHECK_IN_BOOKING", "Booking", booking.getId(), "Checked in to booking " + booking.getBookingReference(), null);
        return mapToDto(booking);
    }

    @Transactional
    public BookingDto cancelBooking(Long bookingId, String reason, UserPrincipal currentUser) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + bookingId));

        if (!booking.getUser().getId().equals(currentUser.getId()) && !currentUser.getRole().equals("ADMIN") && !currentUser.getRole().equals("RESOURCE_MANAGER")) {
            throw new BadRequestException("Not authorized to cancel this booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED
                || booking.getStatus() == BookingStatus.COMPLETED
                || booking.getStatus() == BookingStatus.REJECTED
                || booking.getStatus() == BookingStatus.AUTO_RELEASED) {
            throw new BadRequestException("Booking cannot be cancelled in status: " + booking.getStatus());
        }

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancellationReason(reason);
        booking = bookingRepository.save(booking);

        auditLogService.logAction(currentUser.getId(), currentUser.getEmail(), "CANCEL_BOOKING", "Booking", booking.getId(), "Cancelled booking " + booking.getBookingReference() + ". Reason: " + reason, null);
        notificationService.sendNotification(booking.getUser(), booking, "Booking Cancelled", "Your booking (" + booking.getBookingReference() + ") was cancelled.", NotificationType.CONFIRMATION);

        // Immediate Release: Offer available slot to next FIFO Waitlist user (SRS FR-16)
        waitlistService.processNextWaitlistUser(booking.getResource().getId(), booking.getStartTime(), booking.getEndTime());

        return mapToDto(booking);
    }

    @Transactional(readOnly = true)
    public PageResponse<BookingDto> getUserBookings(Long userId, Pageable pageable) {
        Page<BookingDto> page = bookingRepository.findByUserId(userId, pageable).map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<BookingDto> getAllBookings(BookingStatus status, Pageable pageable) {
        Page<Booking> bookings = (status != null) 
            ? bookingRepository.findByStatus(status, pageable) 
            : bookingRepository.findAll(pageable);
        return PageResponse.from(bookings.map(this::mapToDto));
    }

    @Transactional(readOnly = true)
    public BookingDto getBookingById(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        return mapToDto(booking);
    }

    @Transactional(readOnly = true)
    public List<BookingDto> getResourceBookingsInRange(Long resourceId, LocalDateTime start, LocalDateTime end) {
        return bookingRepository.findConflictingBookings(resourceId, start, end).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public BookingDto mapToDto(Booking booking) {
        return BookingDto.builder()
                .id(booking.getId())
                .bookingReference(booking.getBookingReference())
                .userId(booking.getUser().getId())
                .userName(booking.getUser().getFullName())
                .userEmail(booking.getUser().getEmail())
                .resourceId(booking.getResource().getId())
                .resourceName(booking.getResource().getName())
                .resourceCategory(booking.getResource().getCategory())
                .resourceLocation(booking.getResource().getLocation())
                .startTime(booking.getStartTime())
                .endTime(booking.getEndTime())
                .purpose(booking.getPurpose())
                .status(booking.getStatus())
                .isRecurring(booking.getIsRecurring())
                .recurringGroupId(booking.getRecurringGroupId())
                .checkedInAt(booking.getCheckedInAt())
                .cancellationReason(booking.getCancellationReason())
                .createdAt(booking.getCreatedAt())
                .updatedAt(booking.getUpdatedAt())
                .build();
    }
}
