package com.sigem.domain;

public enum MaintenanceType {
    PREVENTIVE("Preventivo"),
    CORRECTIVE("Correctivo");

    private final String label;

    MaintenanceType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
