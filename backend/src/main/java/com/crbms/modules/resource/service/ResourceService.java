package com.crbms.modules.resource.service;

import com.crbms.common.exception.ResourceNotFoundException;
import com.crbms.common.response.PageResponse;
import com.crbms.modules.resource.domain.Resource;
import com.crbms.modules.resource.domain.ResourceCategory;
import com.crbms.modules.resource.domain.ResourceStatus;
import com.crbms.modules.resource.dto.ResourceDto;
import com.crbms.modules.resource.dto.ResourceRequest;
import com.crbms.modules.resource.repository.ResourceRepository;
import com.crbms.modules.resource.repository.ResourceSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ResourceService {

    private final ResourceRepository resourceRepository;

    @Transactional(readOnly = true)
    public PageResponse<ResourceDto> searchResources(String search, ResourceCategory category, String location, Integer minCapacity, ResourceStatus status, Pageable pageable) {
        Specification<Resource> spec = ResourceSpecification.filter(search, category, location, minCapacity, status);
        Page<ResourceDto> page = resourceRepository.findAll(spec, pageable).map(this::mapToDto);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public ResourceDto getResourceById(Long id) {
        Resource resource = resourceRepository.findById(id)
                .filter(r -> !r.getIsDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found with id: " + id));
        return mapToDto(resource);
    }

    @Transactional
    public ResourceDto createResource(ResourceRequest request) {
        Resource resource = Resource.builder()
                .name(request.getName())
                .category(request.getCategory())
                .location(request.getLocation())
                .capacity(request.getCapacity())
                .description(request.getDescription())
                .requiresApproval(request.getRequiresApproval() != null ? request.getRequiresApproval() : false)
                .status(request.getStatus() != null ? request.getStatus() : ResourceStatus.AVAILABLE)
                .isDeleted(false)
                .build();

        resource = resourceRepository.save(resource);
        return mapToDto(resource);
    }

    @Transactional
    public ResourceDto updateResource(Long id, ResourceRequest request) {
        Resource resource = resourceRepository.findById(id)
                .filter(r -> !r.getIsDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found with id: " + id));

        resource.setName(request.getName());
        resource.setCategory(request.getCategory());
        resource.setLocation(request.getLocation());
        resource.setCapacity(request.getCapacity());
        resource.setDescription(request.getDescription());
        if (request.getRequiresApproval() != null) {
            resource.setRequiresApproval(request.getRequiresApproval());
        }
        if (request.getStatus() != null) {
            resource.setStatus(request.getStatus());
        }

        resource = resourceRepository.save(resource);
        return mapToDto(resource);
    }

    @Transactional
    public void deleteResource(Long id) {
        Resource resource = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found with id: " + id));
        resource.setIsDeleted(true);
        resourceRepository.save(resource);
    }

    public ResourceDto mapToDto(Resource resource) {
        return ResourceDto.builder()
                .id(resource.getId())
                .name(resource.getName())
                .category(resource.getCategory())
                .location(resource.getLocation())
                .capacity(resource.getCapacity())
                .description(resource.getDescription())
                .requiresApproval(resource.getRequiresApproval())
                .status(resource.getStatus())
                .createdAt(resource.getCreatedAt())
                .updatedAt(resource.getUpdatedAt())
                .build();
    }
}
