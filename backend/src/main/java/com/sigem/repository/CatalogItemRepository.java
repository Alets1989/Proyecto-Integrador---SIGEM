package com.sigem.repository;

import com.sigem.domain.CatalogItem;
import com.sigem.domain.CatalogType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CatalogItemRepository extends JpaRepository<CatalogItem, Long> {

    List<CatalogItem> findByTypeOrderBySortOrderAscNameAsc(CatalogType type);

    List<CatalogItem> findByTypeAndActiveTrueOrderBySortOrderAscNameAsc(CatalogType type);

    Optional<CatalogItem> findByIdAndType(Long id, CatalogType type);

    boolean existsByTypeAndCodeIgnoreCase(CatalogType type, String code);

    List<CatalogItem> findAllByOrderByTypeAscSortOrderAscNameAsc();
}
