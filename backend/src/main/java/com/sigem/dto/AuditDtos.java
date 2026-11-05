package com.sigem.dto;

import java.time.Instant;

public final class AuditDtos {

    private AuditDtos() {
    }

    public record AuditResponse(
            Long id,
            String actorName,
            String action,
            String entityType,
            Long entityId,
            String details,
            String ipAddress,
            Instant createdAt
    ) {
    }
}
