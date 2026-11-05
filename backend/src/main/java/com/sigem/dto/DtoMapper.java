package com.sigem.dto;

import com.sigem.domain.*;

public final class DtoMapper {

    private DtoMapper() {
    }

    public static UserDtos.UserSummary toUserSummary(User user) {
        if (user == null) {
            return null;
        }
        return new UserDtos.UserSummary(user.getId(), user.getFullName(), user.getEmail());
    }

    public static UserDtos.UserResponse toUser(User user) {
        return new UserDtos.UserResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getRole().getLabel(),
                user.getPhone(),
                user.getDepartment() == null ? null : user.getDepartment().getId(),
                user.getDepartment() == null ? null : user.getDepartment().getName(),
                user.isActive(),
                user.getCreatedAt()
        );
    }

    public static CatalogDtos.CatalogResponse toCatalog(CatalogItem item) {
        return new CatalogDtos.CatalogResponse(
                item.getId(),
                item.getType(),
                item.getType().getLabel(),
                item.getCode(),
                item.getName(),
                item.getDescription(),
                item.isActive(),
                item.getSortOrder()
        );
    }

    public static EquipmentDtos.EquipmentSummary toEquipmentSummary(Equipment equipment) {
        if (equipment == null) {
            return null;
        }
        return new EquipmentDtos.EquipmentSummary(
                equipment.getId(),
                equipment.getCode(),
                equipment.getName(),
                equipment.getLocation() == null ? null : equipment.getLocation().getName()
        );
    }

    public static EquipmentDtos.EquipmentResponse toEquipment(Equipment equipment) {
        return new EquipmentDtos.EquipmentResponse(
                equipment.getId(),
                equipment.getCode(),
                equipment.getName(),
                equipment.getType() == null ? null : equipment.getType().getId(),
                equipment.getType() == null ? null : equipment.getType().getName(),
                equipment.getBrand() == null ? null : equipment.getBrand().getId(),
                equipment.getBrand() == null ? null : equipment.getBrand().getName(),
                equipment.getModel(),
                equipment.getSerialNumber(),
                equipment.getLocation() == null ? null : equipment.getLocation().getId(),
                equipment.getLocation() == null ? null : equipment.getLocation().getName(),
                equipment.getStatus(),
                equipment.getStatus() == null ? null : equipment.getStatus().getLabel(),
                equipment.getAcquisitionDate(),
                equipment.getNotes(),
                equipment.isActive(),
                equipment.getCreatedAt()
        );
    }

    public static WorkOrderDtos.WorkOrderResponse toWorkOrder(WorkOrder workOrder) {
        if (workOrder == null) {
            return null;
        }
        MaintenanceRequest request = workOrder.getRequest();
        return new WorkOrderDtos.WorkOrderResponse(
                workOrder.getId(),
                workOrder.getFolio(),
                request == null ? null : request.getId(),
                request == null ? null : request.getFolio(),
                request == null ? null : request.getTitle(),
                toUserSummary(workOrder.getTechnician()),
                workOrder.getDiagnosis(),
                workOrder.getSolution(),
                workOrder.getStatus(),
                workOrder.getStatus() == null ? null : workOrder.getStatus().getLabel(),
                workOrder.getStartedAt(),
                workOrder.getClosedAt(),
                workOrder.getLaborCost(),
                workOrder.getPartsCost(),
                workOrder.getCreatedAt()
        );
    }

    public static RequestDtos.RequestResponse toRequest(MaintenanceRequest request, WorkOrder workOrder) {
        return new RequestDtos.RequestResponse(
                request.getId(),
                request.getFolio(),
                request.getTitle(),
                request.getDescription(),
                toEquipmentSummary(request.getEquipment()),
                toUserSummary(request.getRequester()),
                toUserSummary(request.getAssignedTo()),
                request.getPriority(),
                request.getPriority().getLabel(),
                request.getStatus(),
                request.getStatus().getLabel(),
                request.getType(),
                request.getType().getLabel(),
                request.getCreatedAt(),
                request.getUpdatedAt(),
                request.getClosedAt(),
                toWorkOrder(workOrder)
        );
    }

    public static AuditDtos.AuditResponse toAudit(AuditLog log) {
        return new AuditDtos.AuditResponse(
                log.getId(),
                log.getActor() == null ? "Sistema" : log.getActor().getFullName(),
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDetails(),
                log.getIpAddress(),
                log.getCreatedAt()
        );
    }
}
