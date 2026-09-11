package com.sigem.domain;

public enum Role {
    SUPER_ADMIN("Super Administrador"),
    COORDINATOR("Coordinador"),
    TECHNICIAN("Tecnico"),
    REQUESTER("Solicitante");

    private final String label;

    Role(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
