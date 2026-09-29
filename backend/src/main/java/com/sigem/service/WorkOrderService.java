package com.sigem.service;

import com.sigem.common.ApiException;
import com.sigem.domain.*;
import com.sigem.dto.DtoMapper;
import com.sigem.dto.WorkOrderDtos;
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
public class WorkOrderService {

    private final WorkOrderRepository workOrderRepository;
    private final MaintenanceRequestRepository requestRepository;
    private final UserRepository userRepository;
    private final EquipmentRepository equipmentRepository;
    private final CurrentUserService currentUserService;
    private final AuditService auditService;

    public WorkOrderService(WorkOrderRepository workOrderRepository,
                            MaintenanceRequestRepository requestRepository,
                            UserRepository userRepository,
                            EquipmentRepository equipmentRepository,
                            CurrentUserService currentUserService,
                            AuditService auditService) {
        this.workOrderRepository = workOrderRepository;
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
        this.equipmentRepository = equipmentRepository;
        this.currentUserService = currentUserService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<WorkOrderDtos.WorkOrderResponse> list() {
        User current = currentUserService.requireCurrentUser();
        List<WorkOrder> workOrders = switch (current.getRole()) {
            case SUPER_ADMIN, COORDINATOR -> workOrderRepository.findAllByOrderByCreatedAtDesc();
            case TECHNICIAN -> workOrderRepository.findByTechnicianIdOrderByCreatedAtDesc(current.getId());
            case REQUESTER -> workOrderRepository.findByRequestRequesterIdOrderByCreatedAtDesc(current.getId());
        };
        return workOrders.stream().map(DtoMapper::toWorkOrder).toList();
    }

    @Transactional(readOnly = true)
    public WorkOrderDtos.WorkOrderResponse get(Long id) {
        WorkOrder workOrder = find(id);
        ensureCanView(workOrder, currentUserService.requireCurrentUser());
        return DtoMapper.toWorkOrder(workOrder);
    }

    @Transactional(readOnly = true)
    public WorkOrderDtos.WorkOrderResponse getByRequest(Long requestId) {
        WorkOrder workOrder = workOrderRepository.findByRequestId(requestId)
                .orElseThrow(() -> ApiException.notFound("La solicitud no tiene orden de trabajo"));
        ensureCanView(workOrder, currentUserService.requireCurrentUser());
        return DtoMapper.toWorkOrder(workOrder);
    }

    @Transactional
    public WorkOrderDtos.WorkOrderResponse create(WorkOrderDtos.WorkOrderCreate dto) {
        MaintenanceRequest request = requestRepository.findById(dto.requestId())
                .orElseThrow(() -> ApiException.notFound("Solicitud no encontrada"));

        User current = currentUserService.requireCurrentUser();
        if (current.getRole() == Role.TECHNICIAN && !current.getId().equals(dto.technicianId())) {
            throw ApiException.forbidden("Un tecnico solo puede crear ordenes para si mismo");
        }

        if (workOrderRepository.findByRequestId(request.getId()).isPresent()) {
            throw ApiException.conflict("La solicitud ya tiene una orden de trabajo");
        }
        if (request.getStatus() == RequestStatus.COMPLETED || request.getStatus() == RequestStatus.CANCELLED) {
            throw ApiException.badRequest("No se puede crear una orden para una solicitud cerrada");
        }

        User technician = userRepository.findById(dto.technicianId())
                .filter(User::isActive)
                .filter(user -> user.getRole() == Role.TECHNICIAN)
                .orElseThrow(() -> ApiException.badRequest("El tecnico seleccionado no existe o no esta activo"));

        request.setAssignedTo(technician);
        request.setStatus(RequestStatus.IN_PROGRESS);
        requestRepository.save(request);

        WorkOrder workOrder = WorkOrder.builder()
                .folio(nextFolio())
                .request(request)
                .technician(technician)
                .status(WorkOrderStatus.IN_PROGRESS)
                .startedAt(Instant.now())
                .build();

        WorkOrder saved = workOrderRepository.save(workOrder);
        auditService.log("WORK_ORDER_CREATED", "WorkOrder", saved.getId(),
                "Orden de trabajo creada: " + saved.getFolio() + " para " + request.getFolio());
        return DtoMapper.toWorkOrder(saved);
    }

    @Transactional
    public WorkOrderDtos.WorkOrderResponse update(Long id, WorkOrderDtos.WorkOrderUpdate dto) {
        WorkOrder workOrder = find(id);
        User current = currentUserService.requireCurrentUser();
        ensureCanManage(workOrder, current);

        if (workOrder.getStatus() == WorkOrderStatus.COMPLETED) {
            throw ApiException.badRequest("La orden de trabajo ya esta completada");
        }

        workOrder.setDiagnosis(dto.diagnosis());
        workOrder.setSolution(dto.solution());
        workOrder.setLaborCost(dto.laborCost());
        workOrder.setPartsCost(dto.partsCost());
        applyStatus(workOrder, dto.status());

        WorkOrder saved = workOrderRepository.save(workOrder);
        auditService.log("WORK_ORDER_UPDATED", "WorkOrder", saved.getId(),
                "Orden de trabajo actualizada: " + saved.getFolio() + " / " + saved.getStatus());
        return DtoMapper.toWorkOrder(saved);
    }

    @Transactional
    public WorkOrderDtos.WorkOrderResponse close(Long id, WorkOrderDtos.WorkOrderCloseRequest dto) {
        WorkOrder workOrder = find(id);
        User current = currentUserService.requireCurrentUser();
        ensureCanManage(workOrder, current);

        if (workOrder.getStatus() == WorkOrderStatus.COMPLETED) {
            throw ApiException.badRequest("La orden de trabajo ya esta completada");
        }

        if (dto.solution() != null) {
            workOrder.setSolution(dto.solution());
        }
        workOrder.setLaborCost(dto.laborCost());
        workOrder.setPartsCost(dto.partsCost());
        applyStatus(workOrder, WorkOrderStatus.COMPLETED);

        WorkOrder saved = workOrderRepository.save(workOrder);
        auditService.log("WORK_ORDER_CLOSED", "WorkOrder", saved.getId(),
                "Orden de trabajo cerrada: " + saved.getFolio());
        return DtoMapper.toWorkOrder(saved);
    }

    private void applyStatus(WorkOrder workOrder, WorkOrderStatus status) {
        MaintenanceRequest request = workOrder.getRequest();
        workOrder.setStatus(status);

        switch (status) {
            case OPEN -> {
                request.setStatus(RequestStatus.ASSIGNED);
                request.setClosedAt(null);
            }
            case IN_PROGRESS -> {
                if (workOrder.getStartedAt() == null) {
                    workOrder.setStartedAt(Instant.now());
                }
                request.setStatus(RequestStatus.IN_PROGRESS);
                request.setClosedAt(null);
            }
            case COMPLETED -> {
                Instant now = Instant.now();
                workOrder.setClosedAt(now);
                request.setStatus(RequestStatus.COMPLETED);
                request.setClosedAt(now);
                Equipment equipment = request.getEquipment();
                equipment.setStatus(EquipmentStatus.OPERATIONAL);
                equipmentRepository.save(equipment);
            }
            case CANCELLED -> {
                workOrder.setClosedAt(Instant.now());
                request.setStatus(request.getAssignedTo() == null ? RequestStatus.PENDING : RequestStatus.ASSIGNED);
                request.setClosedAt(null);
            }
        }
        requestRepository.save(request);
    }

    private WorkOrder find(Long id) {
        return workOrderRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Orden de trabajo no encontrada"));
    }

    private void ensureCanManage(WorkOrder workOrder, User current) {
        boolean admin = current.getRole() == Role.SUPER_ADMIN || current.getRole() == Role.COORDINATOR;
        boolean assigned = workOrder.getTechnician().getId().equals(current.getId());
        if (!admin && !assigned) {
            throw ApiException.forbidden("No puedes modificar esta orden de trabajo");
        }
    }

    private void ensureCanView(WorkOrder workOrder, User current) {
        boolean admin = current.getRole() == Role.SUPER_ADMIN || current.getRole() == Role.COORDINATOR;
        boolean assigned = workOrder.getTechnician().getId().equals(current.getId());
        boolean requester = workOrder.getRequest().getRequester().getId().equals(current.getId());
        if (!admin && !assigned && !requester) {
            throw ApiException.forbidden("No tienes acceso a esta orden de trabajo");
        }
    }

    private String nextFolio() {
        int year = Year.now().getValue();
        long sequence = workOrderRepository.count() + 1;
        String folio;
        do {
            folio = "WO-%d-%04d".formatted(year, sequence++);
        } while (workOrderRepository.existsByFolio(folio));
        return folio;
    }
}
