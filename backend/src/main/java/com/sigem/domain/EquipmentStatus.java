package com.sigem.domain;

public enum EquipmentStatus {
    OPERATIONAL("Operativo"),
    UNDER_MAINTENANCE("En mantenimiento"),
    OUT_OF_SERVICE("Fuera de servicio"),
    RETIRED("Dado de baja");

    private final String label;

    EquipmentStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
