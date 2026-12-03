package com.crbms.modules.analytics.service;

import com.crbms.modules.booking.domain.BookingStatus;
import com.crbms.modules.booking.repository.BookingRepository;
import com.crbms.modules.department.repository.DepartmentRepository;
import com.crbms.modules.resource.domain.ResourceCategory;
import com.crbms.modules.resource.repository.ResourceRepository;
import com.crbms.modules.user.repository.UserRepository;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final ResourceRepository resourceRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;

    @Data
    @Builder
    public static class SystemStatsSummary {
        private long totalResources;
        private long activeBookings;
        private long pendingApprovals;
        private long totalUsers;
        private double utilizationRate;
        private Map<String, Long> bookingsByCategory;
    }

    @Transactional(readOnly = true)
    public SystemStatsSummary getSystemDashboardStats() {
        long totalResources = resourceRepository.countByIsDeletedFalse();
        long activeBookings = bookingRepository.findByStatus(BookingStatus.CONFIRMED).size() + bookingRepository.findByStatus(BookingStatus.CHECKED_IN).size();
        long pendingApprovals = bookingRepository.findByStatus(BookingStatus.PENDING_APPROVAL).size();
        long totalUsers = userRepository.count();

        double utilizationRate = totalResources > 0 ? ((double) activeBookings / totalResources) * 100.0 : 0.0;

        Map<String, Long> bookingsByCategory = new HashMap<>();
        for (ResourceCategory category : ResourceCategory.values()) {
            long count = bookingRepository.findAll().stream()
                    .filter(b -> b.getResource().getCategory() == category)
                    .count();
            bookingsByCategory.put(category.name(), count);
        }

        return SystemStatsSummary.builder()
                .totalResources(totalResources)
                .activeBookings(activeBookings)
                .pendingApprovals(pendingApprovals)
                .totalUsers(totalUsers)
                .utilizationRate(Math.round(utilizationRate * 10.0) / 10.0)
                .bookingsByCategory(bookingsByCategory)
                .build();
    }
}
