package com.sigem.service;

import com.sigem.common.ApiException;
import com.sigem.domain.*;
import com.sigem.dto.DtoMapper;
import com.sigem.dto.RequestDtos;
import com.sigem.repository.EquipmentRepository;
import com.sigem.repository.MaintenanceRequestRepository;
import com.sigem.repository.UserRepository;
import com.sigem.repository.WorkOrderRepository;
import com.sigem.security.CurrentUserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.Year;
import java.util.List;

@Service
public class MaintenanceRequestService {

    private final MaintenanceRequestRepository requestRepository;
    private final WorkOrderRepository workOrderRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final AuditService auditService;

    public MaintenanceRequestService(MaintenanceRequestRepository requestRepository,
                                     WorkOrderRepository workOrderRepository,
                                     EquipmentRepository equipmentRepository,
                                     UserRepository userRepository,
                                     CurrentUserService currentUserService,
                                     AuditService auditService) {
        this.requestRepository = requestRepository;
        this.workOrderRepository = workOrderRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<RequestDtos.RequestResponse> list() {
        User current = currentUserService.requireCurrentUser();
        List<MaintenanceRequest> requests = switch (current.getRole()) {
            case SUPER_ADMIN, COORDINATOR -> requestRepository.findAllByOrderByCreatedAtDesc();
            case TECHNICIAN -> requestRepository.findByAssignedToIdOrderByCreatedAtDesc(current.getId());
            case REQUESTER -> requestRepository.findByRequesterIdOrderByCreatedAtDesc(current.getId());
        };
        return requests.stream()
                .map(request -> DtoMapper.toRequest(request, workOrderRepository.findByRequestId(request.getId()).orElse(null)))
                .toList();
    }

    @Transactional(readOnly = true)
    public RequestDtos.RequestResponse get(Long id) {
        MaintenanceRequest request = find(id);
        ensureCanView(request, currentUserService.requireCurrentUser());
        return DtoMapper.toRequest(request, workOrderRepository.findByRequestId(id).orElse(null));
    }

    @Transactional
    public RequestDtos.RequestResponse create(RequestDtos.RequestCreate dto) {
        User current = currentUserService.requireCurrentUser();
        Equipment equipment = equipmentRepository.findById(dto.equipmentId())
                .filter(Equipment::isActive)
                .orElseThrow(() -> ApiException.badRequest("El equipo seleccionado no existe o esta inactivo"));

        MaintenanceRequest request = MaintenanceRequest.builder()
                .folio(nextFolio())
                .title(dto.title().trim())
                .description(dto.description().trim())
                .requester(current)
                .equipment(equipment)
                .priority(dto.priority())
                .status(RequestStatus.PENDING)
                .type(dto.type())
                .build();

        MaintenanceRequest saved = requestRepository.save(request);
        auditService.log("REQUEST_CREATED", "MaintenanceRequest", saved.getId(), "Solicitud creada: " + saved.getFolio());
        return DtoMapper.toRequest(saved, null);
    }

    @Transactional
    public RequestDtos.RequestResponse update(Long id, RequestDtos.RequestUpdate dto) {
        MaintenanceRequest request = find(id);
        User current = currentUserService.requireCurrentUser();

        boolean admin = current.getRole() == Role.SUPER_ADMIN || current.getRole() == Role.COORDINATOR;
        boolean ownerPending = request.getRequester().getId().equals(current.getId())
                && request.getStatus() == RequestStatus.PENDING;
        if (!admin && !ownerPending) {
            throw ApiException.forbidden("No puedes editar esta solicitud");
        }

        Equipment equipment = equipmentRepository.findById(dto.equipmentId())
                .filter(Equipment::isActive)
                .orElseThrow(() -> ApiException.badRequest("El equipo seleccionado no existe o esta inactivo"));

        request.setTitle(dto.title().trim());
        request.setDescription(dto.description().trim());
        request.setEquipment(equipment);
        request.setPriority(dto.priority());
        request.setType(dto.type());

        MaintenanceRequest saved = requestRepository.save(request);
        auditService.log("REQUEST_UPDATED", "MaintenanceRequest", saved.getId(), "Solicitud actualizada: " + saved.getFolio());
        return DtoMapper.toRequest(saved, workOrderRepository.findByRequestId(id).orElse(null));
    }

    @Transactional
    public RequestDtos.RequestResponse assign(Long id, Long technicianId) {
        MaintenanceRequest request = find(id);
        User technician = userRepository.findById(technicianId)
                .filter(User::isActive)
                .filter(user -> user.getRole() == Role.TECHNICIAN)
                .orElseThrow(() -> ApiException.badRequest("El tecnico seleccionado no existe o no esta activo"));

        if (request.getStatus() == RequestStatus.COMPLETED || request.getStatus() == RequestStatus.CANCELLED) {
            throw ApiException.badRequest("No se puede asignar una solicitud cerrada");
        }

        request.setAssignedTo(technician);
        if (request.getStatus() == RequestStatus.PENDING) {
            request.setStatus(RequestStatus.ASSIGNED);
        }

        workOrderRepository.findByRequestId(id).ifPresent(workOrder -> {
            if (workOrder.getStatus() != WorkOrderStatus.COMPLETED && workOrder.getStatus() != WorkOrderStatus.CANCELLED) {
                workOrder.setTechnician(technician);
                workOrderRepository.save(workOrder);
            }
        });

        MaintenanceRequest saved = requestRepository.save(request);
        auditService.log("REQUEST_ASSIGNED", "MaintenanceRequest", saved.getId(),
                "Solicitud asignada a " + technician.getFullName());
        return DtoMapper.toRequest(saved, workOrderRepository.findByRequestId(id).orElse(null));
    }

    @Transactional
    public RequestDtos.RequestResponse start(Long id) {
        MaintenanceRequest request = find(id);
        User current = currentUserService.requireCurrentUser();

        boolean admin = current.getRole() == Role.SUPER_ADMIN || current.getRole() == Role.COORDINATOR;
        boolean assignedTech = request.getAssignedTo() != null && request.getAssignedTo().getId().equals(current.getId());
        if (!admin && !assignedTech) {
            throw ApiException.forbidden("Solo el tecnico asignado puede iniciar esta solicitud");
        }
        if (request.getStatus() != RequestStatus.ASSIGNED && request.getStatus() != RequestStatus.PENDING) {
            throw ApiException.badRequest("La solicitud no se puede iniciar en su estado actual");
        }
        if (request.getAssignedTo() == null) {
            throw ApiException.badRequest("Primero debes asignar un tecnico");
        }

        request.setStatus(RequestStatus.IN_PROGRESS);
        MaintenanceRequest saved = requestRepository.save(request);
        auditService.log("REQUEST_STARTED", "MaintenanceRequest", saved.getId(), "Solicitud iniciada: " + saved.getFolio());
        return DtoMapper.toRequest(saved, workOrderRepository.findByRequestId(id).orElse(null));
    }

    @Transactional
    public RequestDtos.RequestResponse cancel(Long id) {
        MaintenanceRequest request = find(id);
        User current = currentUserService.requireCurrentUser();

        boolean admin = current.getRole() == Role.SUPER_ADMIN || current.getRole() == Role.COORDINATOR;
        boolean ownerPending = request.getRequester().getId().equals(current.getId())
                && request.getStatus() == RequestStatus.PENDING;
        if (!admin && !ownerPending) {
            throw ApiException.forbidden("No puedes cancelar esta solicitud");
        }
        if (request.getStatus() == RequestStatus.COMPLETED || request.getStatus() == RequestStatus.CANCELLED) {
            throw ApiException.badRequest("La solicitud ya esta cerrada");
        }

        request.setStatus(RequestStatus.CANCELLED);
        request.setClosedAt(Instant.now());
        workOrderRepository.findByRequestId(id).ifPresent(workOrder -> {
            if (workOrder.getStatus() != WorkOrderStatus.COMPLETED) {
                workOrder.setStatus(WorkOrderStatus.CANCELLED);
                workOrder.setClosedAt(Instant.now());
                workOrderRepository.save(workOrder);
            }
        });

        MaintenanceRequest saved = requestRepository.save(request);
        auditService.log("REQUEST_CANCELLED", "MaintenanceRequest", saved.getId(), "Solicitud cancelada: " + saved.getFolio());
        return DtoMapper.toRequest(saved, workOrderRepository.findByRequestId(id).orElse(null));
    }

    private MaintenanceRequest find(Long id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Solicitud no encontrada"));
    }

    private void ensureCanView(MaintenanceRequest request, User current) {
        boolean admin = current.getRole() == Role.SUPER_ADMIN || current.getRole() == Role.COORDINATOR;
        boolean owner = request.getRequester().getId().equals(current.getId());
        boolean assigned = request.getAssignedTo() != null && request.getAssignedTo().getId().equals(current.getId());
        if (!admin && !owner && !assigned) {
            throw ApiException.forbidden("No tienes acceso a esta solicitud");
        }
    }

    private String nextFolio() {
        int year = Year.now().getValue();
        long sequence = requestRepository.count() + 1;
        String folio;
        do {
            folio = "REQ-%d-%04d".formatted(year, sequence++);
        } while (requestRepository.existsByFolio(folio));
        return folio;
    }
}
