package com.crbms.modules.maintenance.repository;

import com.crbms.modules.maintenance.domain.Maintenance;
import com.crbms.modules.maintenance.domain.MaintenanceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface MaintenanceRepository extends JpaRepository<Maintenance, Long> {

    @Query("SELECT m FROM Maintenance m WHERE m.resource.id = :resourceId " +
           "AND m.status IN (com.crbms.modules.maintenance.domain.MaintenanceStatus.SCHEDULED, com.crbms.modules.maintenance.domain.MaintenanceStatus.IN_PROGRESS) " +
           "AND (:startTime < m.endTime AND :endTime > m.startTime)")
    List<Maintenance> findConflictingMaintenance(@Param("resourceId") Long resourceId,
                                                   @Param("startTime") LocalDateTime startTime,
                                                   @Param("endTime") LocalDateTime endTime);

    Page<Maintenance> findByResourceId(Long resourceId, Pageable pageable);

    List<Maintenance> findByStatus(MaintenanceStatus status);
}
