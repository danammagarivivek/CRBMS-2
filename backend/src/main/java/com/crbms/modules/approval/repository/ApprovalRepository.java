package com.crbms.modules.approval.repository;

import com.crbms.modules.approval.domain.Approval;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ApprovalRepository extends JpaRepository<Approval, Long> {
    Optional<Approval> findByBookingId(Long bookingId);
    Page<Approval> findByApproverId(Long approverId, Pageable pageable);
}
