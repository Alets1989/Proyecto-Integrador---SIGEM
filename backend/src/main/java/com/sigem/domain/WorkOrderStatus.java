package com.sigem.domain;

public enum WorkOrderStatus {
    OPEN("Abierta"),
    IN_PROGRESS("En proceso"),
    COMPLETED("Completada"),
    CANCELLED("Cancelada");

    private final String label;

    WorkOrderStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
