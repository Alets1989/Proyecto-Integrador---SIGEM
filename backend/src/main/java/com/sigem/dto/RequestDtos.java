package com.sigem.dto;

import com.sigem.domain.MaintenanceType;
import com.sigem.domain.Priority;
import com.sigem.domain.RequestStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class RequestDtos {

    private RequestDtos() {
    }

    public record RequestCreate(
            @NotBlank @Size(max = 150) String title,
            @NotBlank @Size(max = 2000) String description,
            @NotNull Long equipmentId,
            @NotNull Priority priority,
            @NotNull MaintenanceType type
    ) {
    }

    public record RequestUpdate(
            @NotBlank @Size(max = 150) String title,
            @NotBlank @Size(max = 2000) String description,
            @NotNull Long equipmentId,
            @NotNull Priority priority,
            @NotNull MaintenanceType type
    ) {
    }

    public record AssignRequest(@NotNull Long technicianId) {
    }

    public record RequestResponse(
            Long id,
            String folio,
            String title,
            String description,
            EquipmentDtos.EquipmentSummary equipment,
            UserDtos.UserSummary requester,
            UserDtos.UserSummary assignedTo,
            Priority priority,
            String priorityLabel,
            RequestStatus status,
            String statusLabel,
            MaintenanceType type,
            String typeLabel,
            Instant createdAt,
            Instant updatedAt,
            Instant closedAt,
            WorkOrderDtos.WorkOrderResponse workOrder
    ) {
    }
}
