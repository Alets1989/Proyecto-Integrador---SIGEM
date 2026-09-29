package com.sigem.service;

import com.sigem.common.ApiException;
import com.sigem.domain.CatalogItem;
import com.sigem.domain.CatalogType;
import com.sigem.dto.CatalogDtos;
import com.sigem.dto.DtoMapper;
import com.sigem.repository.CatalogItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;

@Service
public class CatalogService {

    private final CatalogItemRepository catalogItemRepository;
    private final AuditService auditService;

    public CatalogService(CatalogItemRepository catalogItemRepository, AuditService auditService) {
        this.catalogItemRepository = catalogItemRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.CatalogResponse> list(CatalogType type) {
        List<CatalogItem> items = type == null
                ? catalogItemRepository.findAllByOrderByTypeAscSortOrderAscNameAsc()
                : catalogItemRepository.findByTypeOrderBySortOrderAscNameAsc(type);
        return items.stream().map(DtoMapper::toCatalog).toList();
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.CatalogTypeResponse> types() {
        return Arrays.stream(CatalogType.values())
                .map(type -> new CatalogDtos.CatalogTypeResponse(type.name(), type.getLabel()))
                .toList();
    }

    @Transactional
    public CatalogDtos.CatalogResponse create(CatalogDtos.CatalogRequest request) {
        if (catalogItemRepository.existsByTypeAndCodeIgnoreCase(request.type(), request.code())) {
            throw ApiException.conflict("Ya existe un elemento con ese codigo para el tipo seleccionado");
        }

        CatalogItem item = CatalogItem.builder()
                .type(request.type())
                .code(request.code().trim().toUpperCase())
                .name(request.name().trim())
                .description(request.description())
                .active(request.active() == null || request.active())
                .sortOrder(request.sortOrder() == null ? 0 : request.sortOrder())
                .build();

        CatalogItem saved = catalogItemRepository.save(item);
        auditService.log("CATALOG_CREATED", "CatalogItem", saved.getId(),
                "Catalogo creado: " + saved.getType() + " / " + saved.getCode());
        return DtoMapper.toCatalog(saved);
    }

    @Transactional
    public CatalogDtos.CatalogResponse update(Long id, CatalogDtos.CatalogRequest request) {
        CatalogItem item = catalogItemRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Elemento de catalogo no encontrado"));

        boolean typeChanged = item.getType() != request.type();
        boolean codeChanged = !item.getCode().equalsIgnoreCase(request.code());
        if ((typeChanged || codeChanged)
                && catalogItemRepository.existsByTypeAndCodeIgnoreCase(request.type(), request.code())) {
            throw ApiException.conflict("Ya existe un elemento con ese codigo para el tipo seleccionado");
        }

        item.setType(request.type());
        item.setCode(request.code().trim().toUpperCase());
        item.setName(request.name().trim());
        item.setDescription(request.description());
        if (request.active() != null) {
            item.setActive(request.active());
        }
        if (request.sortOrder() != null) {
            item.setSortOrder(request.sortOrder());
        }

        CatalogItem saved = catalogItemRepository.save(item);
        auditService.log("CATALOG_UPDATED", "CatalogItem", saved.getId(),
                "Catalogo actualizado: " + saved.getType() + " / " + saved.getCode());
        return DtoMapper.toCatalog(saved);
    }

    @Transactional
    public void deactivate(Long id) {
        CatalogItem item = catalogItemRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Elemento de catalogo no encontrado"));
        item.setActive(false);
        catalogItemRepository.save(item);
        auditService.log("CATALOG_DEACTIVATED", "CatalogItem", item.getId(),
                "Catalogo desactivado: " + item.getType() + " / " + item.getCode());
    }
}
