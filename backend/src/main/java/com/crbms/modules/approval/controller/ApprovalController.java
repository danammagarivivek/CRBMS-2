package com.crbms.modules.approval.controller;

import com.crbms.common.response.ApiResponse;
import com.crbms.modules.approval.domain.Approval;
import com.crbms.modules.approval.domain.ApprovalStatus;
import com.crbms.modules.approval.service.ApprovalService;
import com.crbms.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/approvals")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
@Tag(name = "Approval Workflow Module", description = "Endpoints for approving or rejecting pending resource bookings")
public class ApprovalController {

    private final ApprovalService approvalService;

    @Data
    public static class ApprovalActionRequest {
        private String remarks;
    }

    @PostMapping("/{bookingId}/approve")
    @Operation(summary = "Approve pending booking request")
    public ResponseEntity<ApiResponse<Approval>> approveBooking(
            @PathVariable Long bookingId,
            @RequestBody(required = false) ApprovalActionRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        String remarks = request != null ? request.getRemarks() : "Approved by Manager";
        Approval approval = approvalService.processApproval(bookingId, ApprovalStatus.APPROVED, remarks, currentUser);
        return ResponseEntity.ok(ApiResponse.success(approval, "Booking request approved successfully"));
    }

    @PostMapping("/{bookingId}/reject")
    @Operation(summary = "Reject pending booking request")
    public ResponseEntity<ApiResponse<Approval>> rejectBooking(
            @PathVariable Long bookingId,
            @RequestBody(required = false) ApprovalActionRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        String remarks = request != null ? request.getRemarks() : "Rejected by Manager";
        Approval approval = approvalService.processApproval(bookingId, ApprovalStatus.REJECTED, remarks, currentUser);
        return ResponseEntity.ok(ApiResponse.success(approval, "Booking request rejected"));
    }
}
