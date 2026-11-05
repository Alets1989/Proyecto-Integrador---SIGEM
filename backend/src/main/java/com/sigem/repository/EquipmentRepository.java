package com.sigem.repository;

import com.sigem.domain.Equipment;
import com.sigem.domain.EquipmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EquipmentRepository extends JpaRepository<Equipment, Long> {

    List<Equipment> findAllByOrderByCreatedAtDesc();

    Optional<Equipment> findByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCase(String code);

    long countByActiveTrue();

    long countByStatus(EquipmentStatus status);
}
