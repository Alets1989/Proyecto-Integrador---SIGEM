package com.sigem.controller;

import com.sigem.dto.RequestDtos;
import com.sigem.service.MaintenanceRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
public class MaintenanceRequestController {

    private final MaintenanceRequestService requestService;

    public MaintenanceRequestController(MaintenanceRequestService requestService) {
        this.requestService = requestService;
    }

    @GetMapping
    public List<RequestDtos.RequestResponse> list() {
        return requestService.list();
    }

    @GetMapping("/{id}")
    public RequestDtos.RequestResponse get(@PathVariable Long id) {
        return requestService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RequestDtos.RequestResponse create(@Valid @RequestBody RequestDtos.RequestCreate request) {
        return requestService.create(request);
    }

    @PutMapping("/{id}")
    public RequestDtos.RequestResponse update(@PathVariable Long id, @Valid @RequestBody RequestDtos.RequestUpdate request) {
        return requestService.update(id, request);
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','COORDINATOR')")
    public RequestDtos.RequestResponse assign(@PathVariable Long id, @Valid @RequestBody RequestDtos.AssignRequest request) {
        return requestService.assign(id, request.technicianId());
    }

    @PostMapping("/{id}/start")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','COORDINATOR','TECHNICIAN')")
    public RequestDtos.RequestResponse start(@PathVariable Long id) {
        return requestService.start(id);
    }

    @PostMapping("/{id}/cancel")
    public RequestDtos.RequestResponse cancel(@PathVariable Long id) {
        return requestService.cancel(id);
    }
}
