package com.sigem.dto;

import com.sigem.domain.EquipmentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public final class EquipmentDtos {

    private EquipmentDtos() {
    }

    public record EquipmentRequest(
            @NotBlank @Size(max = 40) String code,
            @NotBlank @Size(max = 120) String name,
            @NotNull Long typeId,
            Long brandId,
            @Size(max = 80) String model,
            @Size(max = 80) String serialNumber,
            @NotNull Long locationId,
            @NotNull EquipmentStatus status,
            LocalDate acquisitionDate,
            @Size(max = 500) String notes,
            Boolean active
    ) {
    }

    public record EquipmentResponse(
            Long id,
            String code,
            String name,
            Long typeId,
            String typeName,
            Long brandId,
            String brandName,
            String model,
            String serialNumber,
            Long locationId,
            String locationName,
            EquipmentStatus status,
            String statusLabel,
            LocalDate acquisitionDate,
            String notes,
            boolean active,
            Instant createdAt
    ) {
    }

    public record EquipmentSummary(Long id, String code, String name, String locationName) {
    }
}
