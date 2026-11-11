package com.sigem.config;

import com.sigem.domain.*;
import com.sigem.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.Year;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final CatalogItemRepository catalogRepository;
    private final EquipmentRepository equipmentRepository;
    private final MaintenanceRequestRepository requestRepository;
    private final WorkOrderRepository workOrderRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           CatalogItemRepository catalogRepository,
                           EquipmentRepository equipmentRepository,
                           MaintenanceRequestRepository requestRepository,
                           WorkOrderRepository workOrderRepository,
                           AuditLogRepository auditLogRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.catalogRepository = catalogRepository;
        this.equipmentRepository = equipmentRepository;
        this.requestRepository = requestRepository;
        this.workOrderRepository = workOrderRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("SIGEM: la base de datos ya contiene informacion, se omite la carga inicial.");
            return;
        }

        CatalogItem sistemas = catalog(CatalogType.DEPARTMENT, "SISTEMAS", "Sistemas", "Area de tecnologias de la informacion", 1);
        CatalogItem mantenimiento = catalog(CatalogType.DEPARTMENT, "MANTENIMIENTO", "Mantenimiento", "Area de mantenimiento general", 2);
        CatalogItem laboratorios = catalog(CatalogType.DEPARTMENT, "LABORATORIOS", "Laboratorios", "Coordinacion de laboratorios", 3);
        CatalogItem administracion = catalog(CatalogType.DEPARTMENT, "ADMINISTRACION", "Administracion", "Area administrativa", 4);

        CatalogItem edificioA = catalog(CatalogType.LOCATION, "EDIF-A", "Edificio A", "Planta baja, edificio principal", 1);
        CatalogItem lab1 = catalog(CatalogType.LOCATION, "LAB-1", "Laboratorio de Computo 1", "Edificio A, primer piso", 2);
        CatalogItem lab2 = catalog(CatalogType.LOCATION, "LAB-2", "Laboratorio de Redes", "Edificio A, segundo piso", 3);
        CatalogItem oficina101 = catalog(CatalogType.LOCATION, "OFI-101", "Oficina 101", "Edificio A, primer piso", 4);
        CatalogItem biblioteca = catalog(CatalogType.LOCATION, "BIB-1", "Biblioteca", "Edificio B, planta baja", 5);

        CatalogItem tipoComputo = catalog(CatalogType.EQUIPMENT_TYPE, "COMPUTO", "Equipo de computo", "Computadoras de escritorio y portatiles", 1);
        CatalogItem tipoProyector = catalog(CatalogType.EQUIPMENT_TYPE, "PROYECTOR", "Proyector", "Proyectores multimedia", 2);
        CatalogItem tipoImpresora = catalog(CatalogType.EQUIPMENT_TYPE, "IMPRESORA", "Impresora", "Impresoras y multifuncionales", 3);
        CatalogItem tipoAire = catalog(CatalogType.EQUIPMENT_TYPE, "AIRE", "Aire acondicionado", "Equipos de climatizacion", 4);
        CatalogItem tipoRed = catalog(CatalogType.EQUIPMENT_TYPE, "RED", "Equipo de red", "Switches, routers y access points", 5);

        CatalogItem marcaDell = catalog(CatalogType.BRAND, "DELL", "Dell", "Equipos Dell", 1);
        CatalogItem marcaHp = catalog(CatalogType.BRAND, "HP", "HP", "Equipos HP", 2);
        CatalogItem marcaLenovo = catalog(CatalogType.BRAND, "LENOVO", "Lenovo", "Equipos Lenovo", 3);
        CatalogItem marcaEpson = catalog(CatalogType.BRAND, "EPSON", "Epson", "Proyectores e impresoras Epson", 4);
        CatalogItem marcaLg = catalog(CatalogType.BRAND, "LG", "LG", "Equipos LG", 5);
        CatalogItem marcaGenerica = catalog(CatalogType.BRAND, "GENERIC", "Generica", "Equipos sin marca definida", 6);

        catalog(CatalogType.SPECIALTY, "HARDWARE", "Hardware", "Diagnostico y reparacion de hardware", 1);
        catalog(CatalogType.SPECIALTY, "REDES", "Redes", "Infraestructura de red", 2);
        catalog(CatalogType.SPECIALTY, "SOFTWARE", "Software", "Sistemas y aplicaciones", 3);
        catalog(CatalogType.SPECIALTY, "ELECTRICIDAD", "Electricidad", "Instalaciones electricas", 4);
        catalog(CatalogType.SPECIALTY, "CLIMA", "Climatizacion", "Equipos de aire acondicionado", 5);

        catalog(CatalogType.SPARE_PART_CATEGORY, "REFACCION", "Refaccion", "Piezas de reemplazo", 1);
        catalog(CatalogType.SPARE_PART_CATEGORY, "CONSUMIBLE", "Consumible", "Material de consumo", 2);
        catalog(CatalogType.SPARE_PART_CATEGORY, "HERRAMIENTA", "Herramienta", "Herramienta de trabajo", 3);
        catalog(CatalogType.SUPPLIER, "PROV-01", "Proveedor Local", "Proveedor de refacciones y consumibles", 1);

        User admin = user("Ana", "Administradora", "admin@sigem.local", "Admin123!", Role.SUPER_ADMIN, sistemas, "555-100-0001");
        User coordinador = user("Carlos", "Coordinador", "coordinador@sigem.local", "Coord123!", Role.COORDINATOR, mantenimiento, "555-100-0002");
        User tecnico = user("Tomas", "Tecnico", "tecnico@sigem.local", "Tecnico123!", Role.TECHNICIAN, mantenimiento, "555-100-0003");
        User tecnico2 = user("Teresa", "Tecnica", "tecnica@sigem.local", "Tecnico123!", Role.TECHNICIAN, mantenimiento, "555-100-0004");
        User solicitante = user("Sofia", "Solicitante", "solicitante@sigem.local", "Solicita123!", Role.REQUESTER, laboratorios, "555-100-0005");
        User solicitante2 = user("Raul", "Docente", "docente@sigem.local", "Solicita123!", Role.REQUESTER, administracion, "555-100-0006");

        Equipment eq1 = equipment("EQ-001", "Computadora Dell OptiPlex 7090", tipoComputo, marcaDell, "OptiPlex 7090", "DL-7090-001", lab1, EquipmentStatus.OPERATIONAL, "Equipo de practicas");
        Equipment eq2 = equipment("EQ-002", "Proyector Epson PowerLite X49", tipoProyector, marcaEpson, "PowerLite X49", "EP-X49-220", lab2, EquipmentStatus.OPERATIONAL, "Proyector de aulas");
        Equipment eq3 = equipment("EQ-003", "Impresora HP LaserJet Pro M404", tipoImpresora, marcaHp, "LaserJet Pro M404", "HP-M404-118", oficina101, EquipmentStatus.OPERATIONAL, "Impresora administrativa");
        Equipment eq4 = equipment("EQ-004", "Aire acondicionado LG Inverter", tipoAire, marcaLg, "Inverter 2TR", "LG-AC-045", lab1, EquipmentStatus.UNDER_MAINTENANCE, "Climatizacion del laboratorio");
        Equipment eq5 = equipment("EQ-005", "Switch Cisco Catalyst 24 puertos", tipoRed, marcaGenerica, "Catalyst 2960", "CS-2960-024", lab2, EquipmentStatus.OPERATIONAL, "Switch principal del laboratorio");
        Equipment eq6 = equipment("EQ-006", "Computadora Lenovo ThinkCentre", tipoComputo, marcaLenovo, "ThinkCentre M70q", "LN-M70Q-009", biblioteca, EquipmentStatus.OUT_OF_SERVICE, "Equipo de consulta");

        Instant now = Instant.now();

        MaintenanceRequest req1 = request("REQ-%d-0001".formatted(Year.now().getValue()),
                "Mantenimiento preventivo de computadoras",
                "Se solicita limpieza interna, revision de conexiones y actualizacion de software del equipo.",
                solicitante, eq1, Priority.MEDIUM, MaintenanceType.PREVENTIVE, RequestStatus.COMPLETED, tecnico,
                now.minus(Duration.ofDays(150)), now.minus(Duration.ofDays(146)));

        MaintenanceRequest req2 = request("REQ-%d-0002".formatted(Year.now().getValue()),
                "Proyector no enciende",
                "El proyector del laboratorio de redes no enciende y la luz de estado parpadea en rojo.",
                solicitante2, eq2, Priority.HIGH, MaintenanceType.CORRECTIVE, RequestStatus.COMPLETED, tecnico2,
                now.minus(Duration.ofDays(120)), now.minus(Duration.ofDays(117)));

        MaintenanceRequest req3 = request("REQ-%d-0003".formatted(Year.now().getValue()),
                "Impresora con atascos frecuentes",
                "La impresora administrativa presenta atascos de papel de forma constante.",
                solicitante, eq3, Priority.LOW, MaintenanceType.CORRECTIVE, RequestStatus.COMPLETED, tecnico,
                now.minus(Duration.ofDays(90)), now.minus(Duration.ofDays(88)));

        MaintenanceRequest req4 = request("REQ-%d-0004".formatted(Year.now().getValue()),
                "Cambio de switch de red",
                "Se solicita reemplazo del switch del laboratorio por un modelo con mayor capacidad.",
                solicitante2, eq5, Priority.HIGH, MaintenanceType.PREVENTIVE, RequestStatus.CANCELLED, null,
                now.minus(Duration.ofDays(60)), now.minus(Duration.ofDays(59)));

        MaintenanceRequest req5 = request("REQ-%d-0005".formatted(Year.now().getValue()),
                "Aire acondicionado sin funcionar",
                "El aire acondicionado del laboratorio no enfria y emite un ruido constante.",
                solicitante, eq4, Priority.CRITICAL, MaintenanceType.CORRECTIVE, RequestStatus.IN_PROGRESS, tecnico2,
                now.minus(Duration.ofDays(20)), null);

        MaintenanceRequest req6 = request("REQ-%d-0006".formatted(Year.now().getValue()),
                "Sin acceso a internet en laboratorio",
                "Los equipos del laboratorio de redes no tienen conectividad a internet.",
                solicitante2, eq5, Priority.HIGH, MaintenanceType.CORRECTIVE, RequestStatus.ASSIGNED, tecnico,
                now.minus(Duration.ofDays(5)), null);

        request("REQ-%d-0007".formatted(Year.now().getValue()),
                "Revision de equipo de biblioteca",
                "El equipo de consulta de la biblioteca no enciende desde ayer.",
                solicitante, eq6, Priority.MEDIUM, MaintenanceType.CORRECTIVE, RequestStatus.PENDING, null,
                now.minus(Duration.ofDays(1)), null);

        request("REQ-%d-0008".formatted(Year.now().getValue()),
                "Revisión de proyector de aula",
                "El proyector presenta una ligera distorsion de color en la esquina superior.",
                solicitante2, eq2, Priority.LOW, MaintenanceType.CORRECTIVE, RequestStatus.PENDING, null,
                now.minus(Duration.ofHours(4)), null);

        WorkOrder wo1 = workOrder("WO-%d-0001".formatted(Year.now().getValue()), req1, tecnico,
                "Equipo con acumulacion de polvo y actualizaciones pendientes.",
                "Se realizo limpieza interna, se revisaron conexiones y se aplicaron actualizaciones.",
                WorkOrderStatus.COMPLETED, new BigDecimal("250.00"), BigDecimal.ZERO,
                now.minus(Duration.ofDays(149)), now.minus(Duration.ofDays(146)));

        WorkOrder wo2 = workOrder("WO-%d-0002".formatted(Year.now().getValue()), req2, tecnico2,
                "Lampara del proyector fundida.",
                "Se reemplazo la lampara y se verifico el funcionamiento.",
                WorkOrderStatus.COMPLETED, new BigDecimal("300.00"), new BigDecimal("1200.00"),
                now.minus(Duration.ofDays(119)), now.minus(Duration.ofDays(117)));

        WorkOrder wo3 = workOrder("WO-%d-0003".formatted(Year.now().getValue()), req3, tecnico,
                "Rodillo de arrastre desgastado.",
                "Se cambio el rodillo y se limpio el mecanismo de arrastre.",
                WorkOrderStatus.COMPLETED, new BigDecimal("200.00"), new BigDecimal("350.00"),
                now.minus(Duration.ofDays(89)), now.minus(Duration.ofDays(88)));

        workOrder("WO-%d-0004".formatted(Year.now().getValue()), req5, tecnico2,
                "Compresor sin presion y ruido en el motor.",
                null,
                WorkOrderStatus.IN_PROGRESS, BigDecimal.ZERO, BigDecimal.ZERO,
                now.minus(Duration.ofDays(19)), null);

        auditLogRepository.saveAll(List.of(
                audit(admin, "LOGIN", "User", admin.getId(), "Inicio de sesion exitoso", "127.0.0.1", now.minus(Duration.ofDays(2))),
                audit(coordinador, "REQUEST_ASSIGNED", "MaintenanceRequest", req6.getId(), "Solicitud asignada a Tomas Tecnico", "127.0.0.1", now.minus(Duration.ofDays(4))),
                audit(tecnico2, "WORK_ORDER_UPDATED", "WorkOrder", 4L, "Orden de trabajo actualizada: WO actual / IN_PROGRESS", "127.0.0.1", now.minus(Duration.ofDays(18)))
        ));

        log.info("SIGEM: datos de demostracion cargados.");
        log.info("Usuarios demo: admin@sigem.local / Admin123! | coordinador@sigem.local / Coord123! | tecnico@sigem.local / Tecnico123! | solicitante@sigem.local / Solicita123!");
    }

    private CatalogItem catalog(CatalogType type, String code, String name, String description, int sortOrder) {
        return catalogRepository.save(CatalogItem.builder()
                .type(type)
                .code(code)
                .name(name)
                .description(description)
                .sortOrder(sortOrder)
                .active(true)
                .build());
    }

    private User user(String firstName, String lastName, String email, String password, Role role,
                      CatalogItem department, String phone) {
        return userRepository.save(User.builder()
                .firstName(firstName)
                .lastName(lastName)
                .email(email)
                .passwordHash(passwordEncoder.encode(password))
                .role(role)
                .department(department)
                .phone(phone)
                .active(true)
                .build());
    }

    private Equipment equipment(String code, String name, CatalogItem type, CatalogItem brand, String model,
                                String serialNumber, CatalogItem location, EquipmentStatus status, String notes) {
        return equipmentRepository.save(Equipment.builder()
                .code(code)
                .name(name)
                .type(type)
                .brand(brand)
                .model(model)
                .serialNumber(serialNumber)
                .location(location)
                .status(status)
                .notes(notes)
                .active(true)
                .build());
    }

    private MaintenanceRequest request(String folio, String title, String description, User requester,
                                       Equipment equipment, Priority priority, MaintenanceType type,
                                       RequestStatus status, User assignedTo, Instant createdAt, Instant closedAt) {
        MaintenanceRequest request = MaintenanceRequest.builder()
                .folio(folio)
                .title(title)
                .description(description)
                .requester(requester)
                .equipment(equipment)
                .priority(priority)
                .type(type)
                .status(status)
                .assignedTo(assignedTo)
                .createdAt(createdAt)
                .updatedAt(closedAt == null ? createdAt : closedAt)
                .closedAt(closedAt)
                .build();
        return requestRepository.save(request);
    }

    private WorkOrder workOrder(String folio, MaintenanceRequest request, User technician, String diagnosis,
                                String solution, WorkOrderStatus status, BigDecimal laborCost, BigDecimal partsCost,
                                Instant startedAt, Instant closedAt) {
        return workOrderRepository.save(WorkOrder.builder()
                .folio(folio)
                .request(request)
                .technician(technician)
                .diagnosis(diagnosis)
                .solution(solution)
                .status(status)
                .laborCost(laborCost)
                .partsCost(partsCost)
                .startedAt(startedAt)
                .closedAt(closedAt)
                .build());
    }

    private AuditLog audit(User actor, String action, String entityType, Long entityId, String details,
                           String ip, Instant createdAt) {
        return AuditLog.builder()
                .actor(actor)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .ipAddress(ip)
                .createdAt(createdAt)
                .build();
    }
}
