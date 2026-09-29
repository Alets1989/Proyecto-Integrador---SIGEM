package com.sigem.service;

import com.sigem.domain.AuditLog;
import com.sigem.domain.User;
import com.sigem.dto.AuditDtos;
import com.sigem.dto.DtoMapper;
import com.sigem.repository.AuditLogRepository;
import com.sigem.security.CurrentUserService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.List;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final CurrentUserService currentUserService;

    public AuditService(AuditLogRepository auditLogRepository, CurrentUserService currentUserService) {
        this.auditLogRepository = auditLogRepository;
        this.currentUserService = currentUserService;
    }

    public void log(String action, String entityType, Long entityId, String details) {
        User actor = currentUserService.currentUser().orElse(null);
        auditLogRepository.save(AuditLog.builder()
                .actor(actor)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .ipAddress(resolveIp())
                .build());
    }

    @Transactional(readOnly = true)
    public List<AuditDtos.AuditResponse> list() {
        return auditLogRepository.findTop200ByOrderByCreatedAtDesc().stream()
                .map(DtoMapper::toAudit)
                .toList();
    }

    private String resolveIp() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpServletRequest request = attributes.getRequest();
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
            return request.getRemoteAddr();
        }
        return null;
    }
}
