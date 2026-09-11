package com.sigem.domain;

public enum CatalogType {
    DEPARTMENT("Departamento"),
    LOCATION("Ubicacion"),
    EQUIPMENT_TYPE("Tipo de equipo"),
    BRAND("Marca"),
    SPECIALTY("Especialidad"),
    SPARE_PART_CATEGORY("Categoria de refaccion"),
    SUPPLIER("Proveedor");

    private final String label;

    CatalogType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
