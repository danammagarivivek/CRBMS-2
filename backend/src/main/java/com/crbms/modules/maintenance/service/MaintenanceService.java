package com.crbms.modules.maintenance.service;

import com.crbms.common.exception.BadRequestException;
import com.crbms.common.exception.ResourceNotFoundException;
import com.crbms.common.response.PageResponse;
import com.crbms.modules.auditlog.service.AuditLogService;
import com.crbms.modules.booking.domain.Booking;
import com.crbms.modules.booking.domain.BookingStatus;
import com.crbms.modules.booking.repository.BookingRepository;
import com.crbms.modules.maintenance.domain.Maintenance;
import com.crbms.modules.maintenance.domain.MaintenanceStatus;
import com.crbms.modules.maintenance.repository.MaintenanceRepository;
import com.crbms.modules.notification.domain.NotificationType;
import com.crbms.modules.notification.service.NotificationService;
import com.crbms.modules.resource.domain.Resource;
import com.crbms.modules.resource.domain.ResourceStatus;
import com.crbms.modules.resource.repository.ResourceRepository;
import com.crbms.modules.user.domain.User;
import com.crbms.modules.user.repository.UserRepository;
import com.crbms.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MaintenanceService {

    private final MaintenanceRepository maintenanceRepository;
    private final ResourceRepository resourceRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    @Transactional
    public Maintenance scheduleMaintenance(Long resourceId, LocalDateTime startTime, LocalDateTime endTime, String reason, UserPrincipal currentUser) {
        User manager = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Resource resource = resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found"));

        if (startTime.isAfter(endTime) || startTime.isEqual(endTime)) {
            throw new BadRequestException("Start time must be before end time");
        }

        Maintenance maintenance = Maintenance.builder()
                .resource(resource)
                .startTime(startTime)
                .endTime(endTime)
                .reason(reason)
                .status(MaintenanceStatus.SCHEDULED)
                .createdBy(manager)
                .build();

        maintenance = maintenanceRepository.save(maintenance);

        // Update resource status if maintenance starts immediately
        if (startTime.isBefore(LocalDateTime.now()) || startTime.isEqual(LocalDateTime.now())) {
            resource.setStatus(ResourceStatus.UNDER_MAINTENANCE);
            resourceRepository.save(resource);
        }

        // Cancel conflicting bookings & notify impacted employees (SRS FR-09)
        List<Booking> conflictingBookings = bookingRepository.findConflictingBookings(resourceId, startTime, endTime);
        for (Booking booking : conflictingBookings) {
            booking.setStatus(BookingStatus.CANCELLED);
            booking.setCancellationReason("Cancelled due to emergency resource maintenance: " + reason);
            bookingRepository.save(booking);

            notificationService.sendNotification(
                    booking.getUser(),
                    booking,
                    "Booking Cancelled - Resource Maintenance",
                    "Your booking for " + resource.getName() + " on " + booking.getStartTime() + " was cancelled due to scheduled maintenance.",
                    NotificationType.MAINTENANCE
            );
        }

        auditLogService.logAction(manager.getId(), manager.getEmail(), "SCHEDULE_MAINTENANCE", "Maintenance", maintenance.getId(), "Scheduled maintenance for " + resource.getName(), null);
        return maintenance;
    }

    @Transactional(readOnly = true)
    public PageResponse<Maintenance> getAllMaintenance(Pageable pageable) {
        Page<Maintenance> page = maintenanceRepository.findAll(pageable);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<Maintenance> getMaintenanceByResource(Long resourceId, Pageable pageable) {
        Page<Maintenance> page = maintenanceRepository.findByResourceId(resourceId, pageable);
        return PageResponse.from(page);
    }
}
