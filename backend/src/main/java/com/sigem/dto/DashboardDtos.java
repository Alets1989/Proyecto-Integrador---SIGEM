package com.sigem.dto;

import java.util.List;
import java.util.Map;

public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record DashboardSummary(
            long totalRequests,
            long openRequests,
            long completedRequests,
            long totalEquipment,
            long operationalEquipment,
            long totalUsers,
            long technicians,
            Map<String, Long> requestsByStatus,
            Map<String, Long> requestsByPriority,
            List<MonthlyPoint> monthlyRequests,
            List<TopItem> topEquipmentTypes
    ) {
    }

    public record MonthlyPoint(String month, long total) {
    }

    public record TopItem(String label, long total) {
    }
}
