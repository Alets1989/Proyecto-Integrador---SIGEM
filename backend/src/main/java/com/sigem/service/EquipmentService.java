package com.sigem.service;

import com.sigem.common.ApiException;
import com.sigem.domain.CatalogItem;
import com.sigem.domain.CatalogType;
import com.sigem.domain.Equipment;
import com.sigem.dto.DtoMapper;
import com.sigem.dto.EquipmentDtos;
import com.sigem.repository.CatalogItemRepository;
import com.sigem.repository.EquipmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EquipmentService {

    private final EquipmentRepository equipmentRepository;
    private final CatalogItemRepository catalogItemRepository;
    private final AuditService auditService;

    public EquipmentService(EquipmentRepository equipmentRepository,
                            CatalogItemRepository catalogItemRepository,
                            AuditService auditService) {
        this.equipmentRepository = equipmentRepository;
        this.catalogItemRepository = catalogItemRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<EquipmentDtos.EquipmentResponse> list() {
        return equipmentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(DtoMapper::toEquipment)
                .toList();
    }

    @Transactional(readOnly = true)
    public EquipmentDtos.EquipmentResponse get(Long id) {
        return DtoMapper.toEquipment(find(id));
    }

    @Transactional
    public EquipmentDtos.EquipmentResponse create(EquipmentDtos.EquipmentRequest request) {
        if (equipmentRepository.existsByCodeIgnoreCase(request.code())) {
            throw ApiException.conflict("Ya existe un equipo con ese codigo");
        }

        Equipment equipment = Equipment.builder()
                .code(request.code().trim().toUpperCase())
                .name(request.name().trim())
                .type(resolve(request.typeId(), CatalogType.EQUIPMENT_TYPE, "tipo de equipo"))
                .brand(resolveOptional(request.brandId(), CatalogType.BRAND, "marca"))
                .model(request.model())
                .serialNumber(request.serialNumber())
                .location(resolve(request.locationId(), CatalogType.LOCATION, "ubicacion"))
                .status(request.status())
                .acquisitionDate(request.acquisitionDate())
                .notes(request.notes())
                .active(request.active() == null || request.active())
                .build();

        Equipment saved = equipmentRepository.save(equipment);
        auditService.log("EQUIPMENT_CREATED", "Equipment", saved.getId(), "Equipo creado: " + saved.getCode());
        return DtoMapper.toEquipment(saved);
    }

    @Transactional
    public EquipmentDtos.EquipmentResponse update(Long id, EquipmentDtos.EquipmentRequest request) {
        Equipment equipment = find(id);

        if (!equipment.getCode().equalsIgnoreCase(request.code()) && equipmentRepository.existsByCodeIgnoreCase(request.code())) {
            throw ApiException.conflict("Ya existe un equipo con ese codigo");
        }

        equipment.setCode(request.code().trim().toUpperCase());
        equipment.setName(request.name().trim());
        equipment.setType(resolve(request.typeId(), CatalogType.EQUIPMENT_TYPE, "tipo de equipo"));
        equipment.setBrand(resolveOptional(request.brandId(), CatalogType.BRAND, "marca"));
        equipment.setModel(request.model());
        equipment.setSerialNumber(request.serialNumber());
        equipment.setLocation(resolve(request.locationId(), CatalogType.LOCATION, "ubicacion"));
        equipment.setStatus(request.status());
        equipment.setAcquisitionDate(request.acquisitionDate());
        equipment.setNotes(request.notes());
        if (request.active() != null) {
            equipment.setActive(request.active());
        }

        Equipment saved = equipmentRepository.save(equipment);
        auditService.log("EQUIPMENT_UPDATED", "Equipment", saved.getId(), "Equipo actualizado: " + saved.getCode());
        return DtoMapper.toEquipment(saved);
    }

    @Transactional
    public void deactivate(Long id) {
        Equipment equipment = find(id);
        equipment.setActive(false);
        equipmentRepository.save(equipment);
        auditService.log("EQUIPMENT_DEACTIVATED", "Equipment", equipment.getId(), "Equipo desactivado: " + equipment.getCode());
    }

    private Equipment find(Long id) {
        return equipmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Equipo no encontrado"));
    }

    private CatalogItem resolve(Long id, CatalogType type, String label) {
        return catalogItemRepository.findByIdAndType(id, type)
                .orElseThrow(() -> ApiException.badRequest("El/la " + label + " seleccionado(a) no existe"));
    }

    private CatalogItem resolveOptional(Long id, CatalogType type, String label) {
        if (id == null) {
            return null;
        }
        return resolve(id, type, label);
    }
}
