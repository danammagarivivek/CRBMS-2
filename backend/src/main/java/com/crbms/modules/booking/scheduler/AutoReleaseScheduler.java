package com.crbms.modules.booking.scheduler;

import com.crbms.modules.auditlog.service.AuditLogService;
import com.crbms.modules.booking.domain.Booking;
import com.crbms.modules.booking.domain.BookingStatus;
import com.crbms.modules.booking.repository.BookingRepository;
import com.crbms.modules.notification.domain.NotificationType;
import com.crbms.modules.notification.service.NotificationService;
import com.crbms.modules.waitlist.service.WaitlistService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class AutoReleaseScheduler {

    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;
    private final WaitlistService waitlistService;
    private final AuditLogService auditLogService;

    @Value("${app.booking.check-in-grace-period-minutes:15}")
    private int checkInGracePeriodMinutes;

    @Scheduled(cron = "0 * * * * *") // Runs every minute
    @Transactional
    public void processAutoRelease() {
        LocalDateTime cutoffTime = LocalDateTime.now().minusMinutes(checkInGracePeriodMinutes);
        List<Booking> unclaimedBookings = bookingRepository.findUnclaimedBookingsEligibleForAutoRelease(cutoffTime);

        if (!unclaimedBookings.isEmpty()) {
            log.info("Found {} unclaimed bookings past grace period. Processing auto-release...", unclaimedBookings.size());
            for (Booking booking : unclaimedBookings) {
                booking.setStatus(BookingStatus.AUTO_RELEASED);
                bookingRepository.save(booking);

                auditLogService.logAction(null, "SYSTEM", "AUTO_RELEASE", "Booking", booking.getId(),
                        "Auto-released booking " + booking.getBookingReference() + " due to missing check-in within " + checkInGracePeriodMinutes + " minutes.", "SYSTEM");

                notificationService.sendNotification(
                        booking.getUser(),
                        booking,
                        "Resource Auto-Released (No Show)",
                        "Your booking (" + booking.getBookingReference() + ") for " + booking.getResource().getName() + " was auto-released because check-in was not completed within " + checkInGracePeriodMinutes + " minutes.",
                        NotificationType.AUTO_RELEASE
                );

                // Offer freed slot to FIFO waitlisted user
                waitlistService.processNextWaitlistUser(booking.getResource().getId(), booking.getStartTime(), booking.getEndTime());
            }
        }
    }
}
