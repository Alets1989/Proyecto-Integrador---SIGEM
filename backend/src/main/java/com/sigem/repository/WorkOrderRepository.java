package com.sigem.repository;

import com.sigem.domain.WorkOrder;
import com.sigem.domain.WorkOrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long> {

    List<WorkOrder> findAllByOrderByCreatedAtDesc();

    List<WorkOrder> findByTechnicianIdOrderByCreatedAtDesc(Long technicianId);

    List<WorkOrder> findByRequestRequesterIdOrderByCreatedAtDesc(Long requesterId);

    Optional<WorkOrder> findByRequestId(Long requestId);

    boolean existsByFolio(String folio);

    long countByStatus(WorkOrderStatus status);
}
