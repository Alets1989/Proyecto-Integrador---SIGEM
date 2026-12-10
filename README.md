# SIGEM — Sistema Integral de Gestión de Mantenimiento

Aplicación web full stack para centralizar el registro de solicitudes de mantenimiento, la asignación de técnicos, el control de órdenes de trabajo y el inventario de equipos de una institución.

Proyecto Integrador · Gestión del Proceso de Desarrollo de Software · Septiembre–Diciembre 2026.

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Backend | Java 21, Spring Boot 3.5.3, Spring Security, Spring Data JPA, Bean Validation, JJWT, Springdoc OpenAPI |
| Base de datos | H2 (desarrollo local sin configuración) y MySQL 8.4 (perfil `mysql` / Docker) |
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router, Axios, Recharts, Sonner, lucide-react |
| PWA | `vite-plugin-pwa` (service worker, manifest e instalación en dispositivo) |
| Pruebas | JUnit 5, MockMvc, Spring Security Test |

## Funcionalidades

- Autenticación con JWT y contraseñas cifradas con BCrypt.
- Control de acceso basado en roles con `@PreAuthorize`.
- Super Administrador con CRUD de usuarios y catálogos maestros.
- Catálogos de departamentos, ubicaciones, tipos de equipo, marcas, especialidades, categorías de refacción y proveedores.
- Inventario de equipos con estado operativo y baja lógica.
- Solicitudes de mantenimiento con folio, prioridad, tipo y flujo de estados.
- Asignación de técnicos y órdenes de trabajo con diagnóstico, solución y costos.
- Panel con indicadores, gráficas de tendencia, distribución por estado/prioridad y tipos de equipo.
- Bitácora de auditoría de las acciones relevantes.
- Interfaz responsiva en español, notificaciones y exportación CSV.
- Aplicación instalable como PWA.

## Roles y permisos

| Rol | Alcance |
| --- | --- |
| `SUPER_ADMIN` | Acceso total, usuarios, catálogos y auditoría. |
| `COORDINATOR` | Inventario, asignación de técnicos, solicitudes y órdenes. |
| `TECHNICIAN` | Solicitudes asignadas y gestión de sus órdenes de trabajo. |
| `REQUESTER` | Registro y seguimiento de sus propias solicitudes. |

## Estructura del repositorio

```text
ProyectoIntegrador/
├── backend/          API REST Spring Boot
├── frontend/         SPA React + Vite + Tailwind
├── docs/             Propuesta, arquitectura y evidencias
├── docker-compose.yml
└── README.md
```

## Puesta en marcha local

### Requisitos

- Java 21
- Node.js 20+
- Docker (opcional, solo si se usa MySQL)

### Backend

```bash
cd backend
./mvnw spring-boot:run          # Linux / macOS
mvnw.cmd spring-boot:run        # Windows
```

La API queda disponible en `http://localhost:8080`.

- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Health check: `http://localhost:8080/api/health`
- Consola H2: `http://localhost:8080/h2-console` (`jdbc:h2:file:./data/sigem`)

La primera ejecución carga catálogos, usuarios y datos de demostración automáticamente.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

La aplicación queda disponible en `http://localhost:5173` y el proxy de Vite redirige `/api` al backend.

### MySQL con Docker (opcional)

```bash
docker compose -f docker-compose.dev.yml up -d
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=mysql
```

El perfil `mysql` usa las variables `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`.

## Usuarios de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Super Administrador | `admin@sigem.local` | `Admin123!` |
| Coordinador | `coordinador@sigem.local` | `Coord123!` |
| Técnico | `tecnico@sigem.local` | `Tecnico123!` |
| Técnica | `tecnica@sigem.local` | `Tecnico123!` |
| Solicitante | `solicitante@sigem.local` | `Solicita123!` |
| Solicitante | `docente@sigem.local` | `Solicita123!` |

## Endpoints principales

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Inicio de sesión y emisión del JWT. |
| `GET` | `/api/auth/me` | Perfil del usuario autenticado. |
| `GET/POST/PUT/PATCH/DELETE` | `/api/users` | Gestión de usuarios (según rol). |
| `GET` | `/api/users/technicians` | Técnicos activos para asignación. |
| `GET/POST/PUT/DELETE` | `/api/catalogs` | Catálogos maestros y sus tipos. |
| `GET/POST/PUT/DELETE` | `/api/equipment` | Inventario de equipos. |
| `GET/POST/PUT` | `/api/requests` | Solicitudes de mantenimiento. |
| `POST` | `/api/requests/{id}/assign` | Asignación de técnico. |
| `POST` | `/api/requests/{id}/start` | Inicio del trabajo. |
| `POST` | `/api/requests/{id}/cancel` | Cancelación de la solicitud. |
| `GET/POST/PUT` | `/api/work-orders` | Órdenes de trabajo. |
| `POST` | `/api/work-orders/{id}/close` | Cierre de la orden y de la solicitud. |
| `GET` | `/api/dashboard/summary` | Indicadores del panel. |
| `GET` | `/api/audit` | Bitácora (solo Super Administrador). |

## Flujo de mantenimiento

```text
PENDING → ASSIGNED → IN_PROGRESS → COMPLETED
   └──────────────┴──────────────→ CANCELLED
```

1. El solicitante registra la solicitud y el equipo afectado.
2. El coordinador asigna un técnico.
3. El técnico inicia el trabajo y se genera la orden de trabajo.
4. Se registran diagnóstico, solución y costos.
5. Al cerrar la orden, la solicitud se completa y el equipo queda operativo.

## Pruebas

```bash
cd backend
./mvnw test
```

La suite cubre autenticación, rechazo de credenciales inválidas, protección de endpoints, lectura del panel, restricciones por rol y creación de solicitudes. Resultado registrado en [docs/pruebas.md](docs/pruebas.md).

## Flujo de ramas y liberación

```text
main (carga inicial)
  └── develop (integración y features)
        ├── PR #1..#6  feature/* → develop
        └── PR #7       develop → test
              └── PR #8 test → prod  (tag v1.0.0)
```

Las ramas `feature/*` se integraron a `develop` mediante merges `--no-ff` que representan los pull requests. `main` permanece con la carga inicial y `prod` contiene la versión liberada.

## Despliegue compartido en EC2

Las versiones de test y prod se publican bajo un único dominio HTTPS. El proxy compartido elimina el prefijo del entorno y reenvía la solicitud al frontend correspondiente:

| Entorno | URL |
| --- | --- |
| Test | `https://elias-mb.duckdns.org/sigem-test/` |
| Producción | `https://elias-mb.duckdns.org/sigem/` |

El build del frontend usa `APP_ENV` para configurar React Router, los recursos, la API y el alcance de la PWA. Las credenciales de entorno de Jenkins deben permitir el origen `https://elias-mb.duckdns.org` (sin incluir una ruta).

## Documentación

- [Propuesta y análisis de requisitos](docs/propuesta.md)
- [Arquitectura y modelo de datos](docs/arquitectura.md)
- [Evidencias de pruebas](docs/pruebas.md)
