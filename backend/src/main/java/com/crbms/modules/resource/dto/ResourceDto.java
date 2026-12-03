package com.crbms.modules.resource.dto;

import com.crbms.modules.resource.domain.ResourceCategory;
import com.crbms.modules.resource.domain.ResourceStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ResourceDto {
    private Long id;
    private String name;
    private ResourceCategory category;
    private String location;
    private Integer capacity;
    private String description;
    private Boolean requiresApproval;
    private ResourceStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
