package com.crbms.modules.user.controller;

import com.crbms.common.exception.ResourceNotFoundException;
import com.crbms.common.response.ApiResponse;
import com.crbms.common.response.PageResponse;
import com.crbms.modules.user.domain.Role;
import com.crbms.modules.user.domain.User;
import com.crbms.modules.user.dto.UserProfileResponse;
import com.crbms.modules.user.repository.UserRepository;
import com.crbms.modules.user.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/admin/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "User Management Module", description = "Endpoints for managing corporate users and role assignments (ADMIN only)")
public class UserController {

    private final UserRepository userRepository;
    private final AuthService authService;

    @Data
    public static class UpdateUserRoleRequest {
        private Role role;
        private Boolean isActive;
    }

    @GetMapping
    @Operation(summary = "Get all users with pagination")
    public ResponseEntity<ApiResponse<PageResponse<UserProfileResponse>>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<UserProfileResponse> users = userRepository.findAll(pageable).map(authService::mapToProfileResponse);
        return ResponseEntity.ok(ApiResponse.success(PageResponse.from(users)));
    }

    @PutMapping("/{id}/role")
    @Operation(summary = "Update user role or active status")
    public ResponseEntity<ApiResponse<UserProfileResponse>> updateUserRole(
            @PathVariable Long id,
            @RequestBody UpdateUserRoleRequest request
    ) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        if (request.getRole() != null) {
            user.setRole(request.getRole());
        }
        if (request.getIsActive() != null) {
            user.setIsActive(request.getIsActive());
        }

        user = userRepository.save(user);
        return ResponseEntity.ok(ApiResponse.success(authService.mapToProfileResponse(user), "User privileges updated successfully"));
    }
}
