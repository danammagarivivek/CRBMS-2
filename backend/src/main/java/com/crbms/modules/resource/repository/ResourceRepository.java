package com.crbms.modules.resource.repository;

import com.crbms.modules.resource.domain.Resource;
import com.crbms.modules.resource.domain.ResourceCategory;
import com.crbms.modules.resource.domain.ResourceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ResourceRepository extends JpaRepository<Resource, Long>, JpaSpecificationExecutor<Resource> {

    List<Resource> findByIsDeletedFalse();

    Page<Resource> findByIsDeletedFalse(Pageable pageable);

    Page<Resource> findByCategoryAndIsDeletedFalse(ResourceCategory category, Pageable pageable);

    Page<Resource> findByStatusAndIsDeletedFalse(ResourceStatus status, Pageable pageable);

    List<Resource> findByCategoryAndStatusAndIsDeletedFalse(ResourceCategory category, ResourceStatus status);

    long countByIsDeletedFalse();
}
