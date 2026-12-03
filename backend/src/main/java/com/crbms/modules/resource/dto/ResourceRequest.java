package com.crbms.modules.resource.dto;

import com.crbms.modules.resource.domain.ResourceCategory;
import com.crbms.modules.resource.domain.ResourceStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ResourceRequest {
    @NotBlank(message = "Resource name is required")
    private String name;

    @NotNull(message = "Resource category is required")
    private ResourceCategory category;

    @NotBlank(message = "Location is required")
    private String location;

    @NotNull(message = "Capacity is required")
    @Min(value = 1, message = "Capacity must be at least 1")
    private Integer capacity;

    private String description;
    private Boolean requiresApproval;
    private ResourceStatus status;
}
