package com.sigem.domain;

public enum RequestStatus {
    PENDING("Pendiente"),
    ASSIGNED("Asignada"),
    IN_PROGRESS("En proceso"),
    COMPLETED("Completada"),
    CANCELLED("Cancelada");

    private final String label;

    RequestStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
