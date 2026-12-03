package com.crbms.modules.maintenance.controller;

import com.crbms.common.response.ApiResponse;
import com.crbms.common.response.PageResponse;
import com.crbms.modules.maintenance.domain.Maintenance;
import com.crbms.modules.maintenance.service.MaintenanceService;
import com.crbms.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/maintenance")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
@Tag(name = "Maintenance Management Module", description = "Endpoints for scheduling and managing resource maintenance windows")
public class MaintenanceController {

    private final MaintenanceService maintenanceService;

    @Data
    public static class ScheduleMaintenanceRequest {
        @NotNull(message = "Resource ID is required")
        private Long resourceId;

        @NotNull(message = "Start time is required")
        private LocalDateTime startTime;

        @NotNull(message = "End time is required")
        @Future(message = "End time must be in the future")
        private LocalDateTime endTime;

        @NotBlank(message = "Reason is required")
        private String reason;
    }

    @PostMapping
    @Operation(summary = "Schedule resource maintenance window")
    public ResponseEntity<ApiResponse<Maintenance>> scheduleMaintenance(
            @Valid @RequestBody ScheduleMaintenanceRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        Maintenance maintenance = maintenanceService.scheduleMaintenance(request.getResourceId(), request.getStartTime(), request.getEndTime(), request.getReason(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(maintenance, "Maintenance window scheduled successfully"));
    }

    @GetMapping
    @Operation(summary = "Get all scheduled maintenance windows")
    public ResponseEntity<ApiResponse<PageResponse<Maintenance>>> getAllMaintenance(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("startTime").descending());
        return ResponseEntity.ok(ApiResponse.success(maintenanceService.getAllMaintenance(pageable)));
    }

    @GetMapping("/resource/{resourceId}")
    @Operation(summary = "Get maintenance schedules for a specific resource")
    public ResponseEntity<ApiResponse<PageResponse<Maintenance>>> getResourceMaintenance(
            @PathVariable Long resourceId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(ApiResponse.success(maintenanceService.getMaintenanceByResource(resourceId, pageable)));
    }
}
