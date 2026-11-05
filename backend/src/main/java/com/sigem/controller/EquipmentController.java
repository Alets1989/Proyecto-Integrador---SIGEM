package com.sigem.controller;

import com.sigem.dto.EquipmentDtos;
import com.sigem.service.EquipmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/equipment")
public class EquipmentController {

    private final EquipmentService equipmentService;

    public EquipmentController(EquipmentService equipmentService) {
        this.equipmentService = equipmentService;
    }

    @GetMapping
    public List<EquipmentDtos.EquipmentResponse> list() {
        return equipmentService.list();
    }

    @GetMapping("/{id}")
    public EquipmentDtos.EquipmentResponse get(@PathVariable Long id) {
        return equipmentService.get(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','COORDINATOR')")
    @ResponseStatus(HttpStatus.CREATED)
    public EquipmentDtos.EquipmentResponse create(@Valid @RequestBody EquipmentDtos.EquipmentRequest request) {
        return equipmentService.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','COORDINATOR')")
    public EquipmentDtos.EquipmentResponse update(@PathVariable Long id, @Valid @RequestBody EquipmentDtos.EquipmentRequest request) {
        return equipmentService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deactivate(@PathVariable Long id) {
        equipmentService.deactivate(id);
    }
}
