package com.sigem.dto;

import com.sigem.domain.CatalogType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record CatalogRequest(
            @NotNull CatalogType type,
            @NotBlank @Size(max = 40) String code,
            @NotBlank @Size(max = 120) String name,
            @Size(max = 300) String description,
            Boolean active,
            Integer sortOrder
    ) {
    }

    public record CatalogResponse(
            Long id,
            CatalogType type,
            String typeLabel,
            String code,
            String name,
            String description,
            boolean active,
            int sortOrder
    ) {
    }

    public record CatalogTypeResponse(String value, String label) {
    }
}
