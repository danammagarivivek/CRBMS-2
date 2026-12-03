package com.crbms.modules.waitlist.repository;

import com.crbms.modules.waitlist.domain.Waitlist;
import com.crbms.modules.waitlist.domain.WaitlistStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface WaitlistRepository extends JpaRepository<Waitlist, Long> {

    List<Waitlist> findByResourceIdAndStatusOrderByQueueOrderAsc(Long resourceId, WaitlistStatus status);

    Page<Waitlist> findByUserId(Long userId, Pageable pageable);

    @Query("SELECT MAX(w.queueOrder) FROM Waitlist w WHERE w.resource.id = :resourceId AND w.status = 'WAITING'")
    Integer findMaxQueueOrderByResource(@Param("resourceId") Long resourceId);

    List<Waitlist> findByStatusAndClaimDeadlineBefore(WaitlistStatus status, LocalDateTime deadline);

    Optional<Waitlist> findByResourceIdAndUserIdAndStatus(Long resourceId, Long userId, WaitlistStatus status);
}
