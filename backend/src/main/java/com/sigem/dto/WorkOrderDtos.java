package com.sigem.dto;

import com.sigem.domain.WorkOrderStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public final class WorkOrderDtos {

    private WorkOrderDtos() {
    }

    public record WorkOrderCreate(
            @NotNull Long requestId,
            @NotNull Long technicianId
    ) {
    }

    public record WorkOrderUpdate(
            @Size(max = 1500) String diagnosis,
            @Size(max = 1500) String solution,
            @NotNull WorkOrderStatus status,
            @PositiveOrZero BigDecimal laborCost,
            @PositiveOrZero BigDecimal partsCost
    ) {
    }

    public record WorkOrderCloseRequest(
            @Size(max = 1500) String solution,
            @PositiveOrZero BigDecimal laborCost,
            @PositiveOrZero BigDecimal partsCost
    ) {
    }

    public record WorkOrderResponse(
            Long id,
            String folio,
            Long requestId,
            String requestFolio,
            String requestTitle,
            UserDtos.UserSummary technician,
            String diagnosis,
            String solution,
            WorkOrderStatus status,
            String statusLabel,
            Instant startedAt,
            Instant closedAt,
            BigDecimal laborCost,
            BigDecimal partsCost,
            Instant createdAt
    ) {
    }
}
