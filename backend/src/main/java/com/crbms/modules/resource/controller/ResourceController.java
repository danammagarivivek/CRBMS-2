package com.crbms.modules.resource.controller;

import com.crbms.common.response.ApiResponse;
import com.crbms.common.response.PageResponse;
import com.crbms.modules.resource.domain.ResourceCategory;
import com.crbms.modules.resource.domain.ResourceStatus;
import com.crbms.modules.resource.dto.ResourceDto;
import com.crbms.modules.resource.dto.ResourceRequest;
import com.crbms.modules.resource.service.ResourceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/resources")
@RequiredArgsConstructor
@Tag(name = "Resource Management Module", description = "Endpoints for managing corporate resources (Meeting Rooms, Laptops, Projectors, Vehicles, Workstations)")
public class ResourceController {

    private final ResourceService resourceService;

    @GetMapping
    @Operation(summary = "Search and filter resources with pagination")
    public ResponseEntity<ApiResponse<PageResponse<ResourceDto>>> searchResources(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) ResourceCategory category,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) Integer minCapacity,
            @RequestParam(required = false) ResourceStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);

        PageResponse<ResourceDto> response = resourceService.searchResources(search, category, location, minCapacity, status, pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get resource by ID")
    public ResponseEntity<ApiResponse<ResourceDto>> getResourceById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(resourceService.getResourceById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
    @Operation(summary = "Create new resource (Admin / Resource Manager)")
    public ResponseEntity<ApiResponse<ResourceDto>> createResource(@Valid @RequestBody ResourceRequest request) {
        ResourceDto created = resourceService.createResource(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(created, "Resource created successfully"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
    @Operation(summary = "Update resource details (Admin / Resource Manager)")
    public ResponseEntity<ApiResponse<ResourceDto>> updateResource(@PathVariable Long id, @Valid @RequestBody ResourceRequest request) {
        ResourceDto updated = resourceService.updateResource(id, request);
        return ResponseEntity.ok(ApiResponse.success(updated, "Resource updated successfully"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESOURCE_MANAGER')")
    @Operation(summary = "Delete (soft delete) resource (Admin / Resource Manager)")
    public ResponseEntity<ApiResponse<Void>> deleteResource(@PathVariable Long id) {
        resourceService.deleteResource(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Resource deleted successfully"));
    }
}
