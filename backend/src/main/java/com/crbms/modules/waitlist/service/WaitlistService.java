package com.crbms.modules.waitlist.service;

import com.crbms.common.exception.BadRequestException;
import com.crbms.common.exception.ConflictException;
import com.crbms.common.exception.ResourceNotFoundException;
import com.crbms.modules.notification.domain.NotificationType;
import com.crbms.modules.notification.service.NotificationService;
import com.crbms.modules.resource.domain.Resource;
import com.crbms.modules.resource.repository.ResourceRepository;
import com.crbms.modules.user.domain.User;
import com.crbms.modules.user.repository.UserRepository;
import com.crbms.modules.waitlist.domain.Waitlist;
import com.crbms.modules.waitlist.domain.WaitlistStatus;
import com.crbms.modules.waitlist.repository.WaitlistRepository;
import com.crbms.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class WaitlistService {

    private final WaitlistRepository waitlistRepository;
    private final ResourceRepository resourceRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public Waitlist joinWaitlist(Long resourceId, LocalDateTime startTime, LocalDateTime endTime, UserPrincipal currentUser) {
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Resource resource = resourceRepository.findById(resourceId)
                .filter(r -> !r.getIsDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found"));

        if (startTime.isAfter(endTime) || startTime.isEqual(endTime)) {
            throw new BadRequestException("Start time must be strictly before end time");
        }

        // Check if user is already on waitlist for this resource
        waitlistRepository.findByResourceIdAndUserIdAndStatus(resourceId, user.getId(), WaitlistStatus.WAITING)
                .ifPresent(w -> {
                    throw new ConflictException("You are already on the waitlist for this resource");
                });

        Integer maxOrder = waitlistRepository.findMaxQueueOrderByResource(resourceId);
        int nextOrder = (maxOrder != null ? maxOrder : 0) + 1;

        Waitlist waitlist = Waitlist.builder()
                .resource(resource)
                .user(user)
                .startTime(startTime)
                .endTime(endTime)
                .queueOrder(nextOrder)
                .status(WaitlistStatus.WAITING)
                .build();

        waitlist = waitlistRepository.save(waitlist);

        notificationService.sendNotification(user, null, "Joined Waitlist",
                "You have joined position #" + nextOrder + " on the waitlist for " + resource.getName(), NotificationType.CONFIRMATION);

        return waitlist;
    }

    @Transactional
    public void processNextWaitlistUser(Long resourceId, LocalDateTime availableStart, LocalDateTime availableEnd) {
        List<Waitlist> waitingUsers = waitlistRepository.findByResourceIdAndStatusOrderByQueueOrderAsc(resourceId, WaitlistStatus.WAITING);
        if (waitingUsers.isEmpty()) {
            log.info("No waitlisted users found for resource ID: {}", resourceId);
            return;
        }

        Waitlist topWaitlist = waitingUsers.get(0);
        topWaitlist.setStatus(WaitlistStatus.NOTIFIED);
        topWaitlist.setNotifiedAt(LocalDateTime.now());
        topWaitlist.setClaimDeadline(LocalDateTime.now().plusMinutes(15)); // 15-minute grace period (SRS FR-16)

        waitlistRepository.save(topWaitlist);

        notificationService.sendNotification(
                topWaitlist.getUser(),
                null,
                "Waitlist Offer Available!",
                "Resource " + topWaitlist.getResource().getName() + " is now available! You have 15 minutes to claim this slot.",
                NotificationType.WAITLIST_OFFER
        );
        log.info("Offered waitlist slot to user ID: {} for resource ID: {}", topWaitlist.getUser().getId(), resourceId);
    }
}
