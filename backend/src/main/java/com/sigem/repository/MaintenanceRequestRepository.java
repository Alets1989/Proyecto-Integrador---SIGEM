package com.sigem.repository;

import com.sigem.domain.MaintenanceRequest;
import com.sigem.domain.Priority;
import com.sigem.domain.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {

    List<MaintenanceRequest> findAllByOrderByCreatedAtDesc();

    List<MaintenanceRequest> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);

    List<MaintenanceRequest> findByAssignedToIdOrderByCreatedAtDesc(Long assignedToId);

    boolean existsByFolio(String folio);

    long countByStatus(RequestStatus status);

    long countByPriority(Priority priority);
}
