package com.crbms.modules.approval.service;

import com.crbms.common.exception.BadRequestException;
import com.crbms.common.exception.ResourceNotFoundException;
import com.crbms.modules.approval.domain.Approval;
import com.crbms.modules.approval.domain.ApprovalStatus;
import com.crbms.modules.approval.repository.ApprovalRepository;
import com.crbms.modules.auditlog.service.AuditLogService;
import com.crbms.modules.booking.domain.Booking;
import com.crbms.modules.booking.domain.BookingStatus;
import com.crbms.modules.booking.repository.BookingRepository;
import com.crbms.modules.notification.domain.NotificationType;
import com.crbms.modules.notification.service.NotificationService;
import com.crbms.modules.user.domain.User;
import com.crbms.modules.user.repository.UserRepository;
import com.crbms.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class ApprovalService {

    private final ApprovalRepository approvalRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    @Transactional
    public Approval processApproval(Long bookingId, ApprovalStatus status, String remarks, UserPrincipal currentApprover) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + bookingId));

        if (booking.getStatus() != BookingStatus.PENDING_APPROVAL) {
            throw new BadRequestException("Booking is not in PENDING_APPROVAL status. Current status: " + booking.getStatus());
        }

        User approver = userRepository.findById(currentApprover.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Approver not found"));

        if (status == ApprovalStatus.APPROVED) {
            booking.setStatus(BookingStatus.CONFIRMED);
        } else {
            booking.setStatus(BookingStatus.REJECTED);
        }

        bookingRepository.save(booking);

        Approval approval = Approval.builder()
                .booking(booking)
                .approver(approver)
                .status(status)
                .remarks(remarks)
                .actionTimestamp(LocalDateTime.now())
                .build();

        approval = approvalRepository.save(approval);

        // Audit & Notification
        auditLogService.logAction(approver.getId(), approver.getEmail(), "PROCESS_APPROVAL", "Approval", approval.getId(), "Set status to " + status + " for booking " + booking.getBookingReference(), null);
        
        String notifMsg = "Your booking request (" + booking.getBookingReference() + ") was " + status.name().toLowerCase() + " by " + approver.getFullName();
        if (remarks != null && !remarks.isBlank()) {
            notifMsg += ". Remarks: " + remarks;
        }
        notificationService.sendNotification(booking.getUser(), booking, "Booking Approval Result: " + status.name(), notifMsg, NotificationType.APPROVAL_RESULT);

        return approval;
    }
}
