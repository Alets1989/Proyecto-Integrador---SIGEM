# Arquitectura de SIGEM

## Visión general

SIGEM se implementa como una aplicación full stack desacoplada:

```text
┌──────────────────────────────┐        HTTPS / JSON        ┌──────────────────────────────┐
│  SPA React + Vite + PWA     │  ───────────────────────▶  │  API REST Spring Boot        │
│  React Router, Axios        │  Authorization: Bearer     │  Spring Security + JWT       │
│  Tailwind, Recharts         │  ◀───────────────────────  │  Spring Data JPA             │
└──────────────────────────────┘                            └──────────────┬───────────────┘
                                                                           │ JDBC
                                                                  ┌────────▼────────┐
                                                                  │ H2 / MySQL 8.4  │
                                                                  └─────────────────┘
```

- **Frontend** consume la API mediante `/api` (proxy de Vite en desarrollo).
- **Backend** valida el JWT en cada solicitud, aplica reglas de negocio y audita las acciones.
- **Persistencia** usa H2 en archivo para desarrollo y MySQL en el perfil `mysql`.

## Capas del backend

```text
com.sigem
├── config        SecurityConfig, DataInitializer
├── controller    Endpoints REST
├── service       Reglas de negocio y transacciones
├── repository    Repositorios Spring Data JPA
├── domain        Entidades y enums
├── dto           Contratos de entrada/salida y DtoMapper
├── security      JWT, filtro, UserDetails, usuario actual
└── common        ApiException, ApiError, GlobalExceptionHandler
```

### Seguridad

1. `POST /api/auth/login` valida correo y contraseña con `BCryptPasswordEncoder`.
2. `JwtService` emite un token firmado con HMAC-SHA y claims `uid`, `role` y `name`.
3. `JwtAuthenticationFilter` valida el token y carga el usuario en el `SecurityContext`.
4. `SecurityConfig` exige autenticación para todo excepto login, health, Swagger y consola H2.
5. Los controladores refuerzan permisos con `@PreAuthorize` y los servicios validan propiedad y alcance de los recursos.

### Manejo de errores

`GlobalExceptionHandler` normaliza las respuestas en `ApiError`:

```json
{
  "timestamp": "2026-11-02T18:20:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Revisa los campos marcados",
  "path": "/api/requests",
  "fields": { "title": "no debe estar vacío" }
}
```

## Modelo de datos

```text
User ──────────────┐
  │ role           │ requester
  │ department     │
  ▼                ▼
CatalogItem   MaintenanceRequest ──── WorkOrder
  │ type            │ equipment        │ technician
  │                 │ assignedTo       │ status, costs
  ▼                 ▼                  ▼
CatalogType     Equipment ──────────── AuditLog
                  │ type / brand / location
```

### Entidades

| Entidad | Propósito |
| --- | --- |
| `User` | Cuenta, rol, departamento y estado. |
| `CatalogItem` | Valores maestros tipados (`CatalogType`). |
| `Equipment` | Inventario con tipo, marca, ubicación y estado. |
| `MaintenanceRequest` | Solicitud con folio, prioridad, tipo y flujo. |
| `WorkOrder` | Orden técnica asociada a una solicitud. |
| `AuditLog` | Trazabilidad de acciones por usuario. |

### Enums de negocio

- `Role`: `SUPER_ADMIN`, `COORDINATOR`, `TECHNICIAN`, `REQUESTER`.
- `Priority`: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
- `RequestStatus`: `PENDING`, `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.
- `WorkOrderStatus`: `OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.
- `EquipmentStatus`: `OPERATIONAL`, `UNDER_MAINTENANCE`, `OUT_OF_SERVICE`, `RETIRED`.
- `MaintenanceType`: `PREVENTIVE`, `CORRECTIVE`.
- `CatalogType`: departamentos, ubicaciones, tipos de equipo, marcas, especialidades, categorías de refacción y proveedores.

## Reglas de negocio relevantes

- Los folios se generan con el patrón `REQ-AAAA-0000` y `WO-AAAA-0000`.
- Una solicitud solo puede tener una orden de trabajo.
- Solo se asigna a usuarios activos con rol `TECHNICIAN`.
- El técnico solo puede iniciar o gestionar sus propias solicitudes/órdenes.
- Un solicitante solo puede editar o cancelar sus solicitudes mientras estén `PENDING`.
- Al completar una orden, la solicitud pasa a `COMPLETED` y el equipo a `OPERATIONAL`.
- Las bajas de usuarios, equipos y catálogos son lógicas (`active = false`) para conservar historial.
- Las acciones relevantes se registran en `AuditLog` con usuario, entidad, detalle e IP.

## Frontend

```text
src/
├── components/   Layout, UI reutilizable, rutas protegidas
├── context/      AuthContext (token + usuario)
├── hooks/        Estado de conexión
├── lib/          Axios, etiquetas, utilidades y CSV
├── pages/        Login, Panel, Solicitudes, Equipos, Órdenes, Usuarios, Catálogos, Auditoría, Perfil
├── types.ts      Contratos TypeScript de la API
├── App.tsx       Rutas y protección por rol
└── main.tsx      Providers, Toaster y registro PWA
```

### Decisiones de UI/UX

- Diseño responsivo con barra lateral colapsable y navegación por rol.
- Tablas con búsqueda, filtros, badges de estado y acciones contextuales.
- Formularios en modales con validación del lado del servidor reflejada en notificaciones.
- Panel con gráficas (tendencia mensual, estados, prioridades y tipos de equipo).
- Exportación CSV con BOM UTF-8 para compatibilidad con Excel.
- PWA con caché de catálogos y assets para consultas rápidas.

## Configuración

Variables de entorno soportadas:

| Variable | Uso |
| --- | --- |
| `JWT_SECRET` | Firma del token (mínimo 32 bytes). |
| `JWT_EXPIRATION_MS` | Vigencia del token (por defecto 12 h). |
| `CORS_ORIGINS` | Orígenes permitidos, separados por coma. |
| `VITE_API_URL` | URL base de la API en el frontend. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Conexión MySQL. |

## Decisiones de diseño

- **Spring Boot 3.5.3** para mantener compatibilidad estable con Spring Security 6 y el ecosistema actual.
- **H2 por defecto** para que el proyecto se ejecute sin infraestructura adicional.
- **Perfil MySQL + Docker Compose** para acercarse a un entorno productivo.
- **Catálogo genérico** en lugar de una tabla por catálogo, reduciendo duplicación sin perder tipado.
- **JWT stateless** para simplificar el despliegue y el consumo desde la SPA.
- **Baja lógica** para preservar la integridad histórica de solicitudes y órdenes.
