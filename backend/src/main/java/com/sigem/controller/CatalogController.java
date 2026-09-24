package com.sigem.controller;

import com.sigem.domain.CatalogType;
import com.sigem.dto.CatalogDtos;
import com.sigem.service.CatalogService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/catalogs")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    public List<CatalogDtos.CatalogResponse> list(@RequestParam(required = false) CatalogType type) {
        return catalogService.list(type);
    }

    @GetMapping("/types")
    public List<CatalogDtos.CatalogTypeResponse> types() {
        return catalogService.types();
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public CatalogDtos.CatalogResponse create(@Valid @RequestBody CatalogDtos.CatalogRequest request) {
        return catalogService.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public CatalogDtos.CatalogResponse update(@PathVariable Long id, @Valid @RequestBody CatalogDtos.CatalogRequest request) {
        return catalogService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deactivate(@PathVariable Long id) {
        catalogService.deactivate(id);
    }
}
