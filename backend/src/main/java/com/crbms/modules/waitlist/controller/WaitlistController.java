package com.crbms.modules.waitlist.controller;

import com.crbms.common.response.ApiResponse;
import com.crbms.modules.waitlist.domain.Waitlist;
import com.crbms.modules.waitlist.service.WaitlistService;
import com.crbms.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/waitlist")
@RequiredArgsConstructor
@Tag(name = "FIFO Waitlist Module", description = "Endpoints for joining resource waitlists")
public class WaitlistController {

    private final WaitlistService waitlistService;

    @Data
    public static class JoinWaitlistRequest {
        @NotNull(message = "Resource ID is required")
        private Long resourceId;

        @NotNull(message = "Start time is required")
        private LocalDateTime startTime;

        @NotNull(message = "End time is required")
        private LocalDateTime endTime;
    }

    @PostMapping("/join")
    @Operation(summary = "Join FIFO waitlist for a fully booked resource")
    public ResponseEntity<ApiResponse<Waitlist>> joinWaitlist(
            @Valid @RequestBody JoinWaitlistRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        Waitlist waitlist = waitlistService.joinWaitlist(request.getResourceId(), request.getStartTime(), request.getEndTime(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(waitlist, "Successfully joined resource waitlist at queue position #" + waitlist.getQueueOrder()));
    }
}
