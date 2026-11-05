package com.sigem.service;

import com.sigem.domain.*;
import com.sigem.dto.DashboardDtos;
import com.sigem.repository.EquipmentRepository;
import com.sigem.repository.MaintenanceRequestRepository;
import com.sigem.repository.UserRepository;
import com.sigem.security.CurrentUserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM");

    private final MaintenanceRequestRepository requestRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;

    public DashboardService(MaintenanceRequestRepository requestRepository,
                            EquipmentRepository equipmentRepository,
                            UserRepository userRepository,
                            CurrentUserService currentUserService) {
        this.requestRepository = requestRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public DashboardDtos.DashboardSummary summary() {
        User current = currentUserService.requireCurrentUser();
        List<MaintenanceRequest> requests = visibleRequests(current);

        long total = requests.size();
        long completed = requests.stream().filter(r -> r.getStatus() == RequestStatus.COMPLETED).count();
        long open = requests.stream()
                .filter(r -> r.getStatus() != RequestStatus.COMPLETED && r.getStatus() != RequestStatus.CANCELLED)
                .count();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (RequestStatus status : RequestStatus.values()) {
            byStatus.put(status.getLabel(), requests.stream().filter(r -> r.getStatus() == status).count());
        }

        Map<String, Long> byPriority = new LinkedHashMap<>();
        for (Priority priority : Priority.values()) {
            byPriority.put(priority.getLabel(), requests.stream().filter(r -> r.getPriority() == priority).count());
        }

        List<DashboardDtos.MonthlyPoint> monthly = new ArrayList<>();
        YearMonth now = YearMonth.now();
        for (int i = 5; i >= 0; i--) {
            YearMonth month = now.minusMonths(i);
            long count = requests.stream()
                    .filter(r -> YearMonth.from(r.getCreatedAt().atZone(ZoneId.systemDefault())).equals(month))
                    .count();
            monthly.add(new DashboardDtos.MonthlyPoint(month.format(MONTH_FORMAT), count));
        }

        Map<String, Long> byType = requests.stream()
                .filter(r -> r.getEquipment() != null && r.getEquipment().getType() != null)
                .collect(Collectors.groupingBy(r -> r.getEquipment().getType().getName(), Collectors.counting()));

        List<DashboardDtos.TopItem> topTypes = byType.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(5)
                .map(entry -> new DashboardDtos.TopItem(entry.getKey(), entry.getValue()))
                .toList();

        return new DashboardDtos.DashboardSummary(
                total,
                open,
                completed,
                equipmentRepository.countByActiveTrue(),
                equipmentRepository.countByStatus(EquipmentStatus.OPERATIONAL),
                userRepository.countByActiveTrue(),
                userRepository.countByRole(Role.TECHNICIAN),
                byStatus,
                byPriority,
                monthly,
                topTypes
        );
    }

    private List<MaintenanceRequest> visibleRequests(User current) {
        return switch (current.getRole()) {
            case SUPER_ADMIN, COORDINATOR -> requestRepository.findAllByOrderByCreatedAtDesc();
            case TECHNICIAN -> requestRepository.findByAssignedToIdOrderByCreatedAtDesc(current.getId());
            case REQUESTER -> requestRepository.findByRequesterIdOrderByCreatedAtDesc(current.getId());
        };
    }
}
