package com.crbms.modules.booking.repository;

import com.crbms.modules.booking.domain.Booking;
import com.crbms.modules.booking.domain.BookingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long>, JpaSpecificationExecutor<Booking> {

    Optional<Booking> findByBookingReference(String bookingReference);

    Page<Booking> findByUserId(Long userId, Pageable pageable);

    List<Booking> findByUserId(Long userId);

    Page<Booking> findByStatus(BookingStatus status, Pageable pageable);

    List<Booking> findByStatus(BookingStatus status);

    @Query("SELECT b FROM Booking b WHERE b.resource.id = :resourceId " +
           "AND b.status IN (com.crbms.modules.booking.domain.BookingStatus.CONFIRMED, com.crbms.modules.booking.domain.BookingStatus.CHECKED_IN, com.crbms.modules.booking.domain.BookingStatus.PENDING_APPROVAL) " +
           "AND (:startTime < b.endTime AND :endTime > b.startTime)")
    List<Booking> findConflictingBookings(@Param("resourceId") Long resourceId,
                                         @Param("startTime") LocalDateTime startTime,
                                         @Param("endTime") LocalDateTime endTime);

    @Query("SELECT b FROM Booking b WHERE b.status = com.crbms.modules.booking.domain.BookingStatus.CONFIRMED " +
           "AND b.checkedInAt IS NULL " +
           "AND b.startTime <= :cutoffTime")
    List<Booking> findUnclaimedBookingsEligibleForAutoRelease(@Param("cutoffTime") LocalDateTime cutoffTime);

    List<Booking> findByResourceIdAndStartTimeBetween(Long resourceId, LocalDateTime start, LocalDateTime end);
}
