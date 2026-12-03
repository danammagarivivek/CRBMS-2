package com.crbms.modules.waitlist.scheduler;

import com.crbms.modules.waitlist.domain.Waitlist;
import com.crbms.modules.waitlist.domain.WaitlistStatus;
import com.crbms.modules.waitlist.repository.WaitlistRepository;
import com.crbms.modules.waitlist.service.WaitlistService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class WaitlistExpiryScheduler {

    private final WaitlistRepository waitlistRepository;
    private final WaitlistService waitlistService;

    @Scheduled(cron = "0 * * * * *") // Runs every minute
    @Transactional
    public void processExpiredWaitlistOffers() {
        List<Waitlist> expiredOffers = waitlistRepository.findByStatusAndClaimDeadlineBefore(WaitlistStatus.NOTIFIED, LocalDateTime.now());

        if (!expiredOffers.isEmpty()) {
            log.info("Processing {} expired waitlist offers...", expiredOffers.size());
            for (Waitlist waitlist : expiredOffers) {
                waitlist.setStatus(WaitlistStatus.EXPIRED);
                waitlistRepository.save(waitlist);

                log.info("Waitlist claim window expired for user ID: {} on resource ID: {}. Triggering next in line...", waitlist.getUser().getId(), waitlist.getResource().getId());
                waitlistService.processNextWaitlistUser(waitlist.getResource().getId(), waitlist.getStartTime(), waitlist.getEndTime());
            }
        }
    }
}
