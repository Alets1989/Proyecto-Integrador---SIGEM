package com.sigem.controller;

import com.sigem.dto.WorkOrderDtos;
import com.sigem.service.WorkOrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/work-orders")
public class WorkOrderController {

    private final WorkOrderService workOrderService;

    public WorkOrderController(WorkOrderService workOrderService) {
        this.workOrderService = workOrderService;
    }

    @GetMapping
    public List<WorkOrderDtos.WorkOrderResponse> list() {
        return workOrderService.list();
    }

    @GetMapping("/{id}")
    public WorkOrderDtos.WorkOrderResponse get(@PathVariable Long id) {
        return workOrderService.get(id);
    }

    @GetMapping("/by-request/{requestId}")
    public WorkOrderDtos.WorkOrderResponse getByRequest(@PathVariable Long requestId) {
        return workOrderService.getByRequest(requestId);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','COORDINATOR','TECHNICIAN')")
    @ResponseStatus(HttpStatus.CREATED)
    public WorkOrderDtos.WorkOrderResponse create(@Valid @RequestBody WorkOrderDtos.WorkOrderCreate request) {
        return workOrderService.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','COORDINATOR','TECHNICIAN')")
    public WorkOrderDtos.WorkOrderResponse update(@PathVariable Long id, @Valid @RequestBody WorkOrderDtos.WorkOrderUpdate request) {
        return workOrderService.update(id, request);
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','COORDINATOR','TECHNICIAN')")
    public WorkOrderDtos.WorkOrderResponse close(@PathVariable Long id, @Valid @RequestBody WorkOrderDtos.WorkOrderCloseRequest request) {
        return workOrderService.close(id, request);
    }
}
