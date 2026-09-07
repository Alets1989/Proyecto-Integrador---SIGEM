# Propuesta de Proyecto Integrador — SIGEM

> Sistema Integral de Gestión de Mantenimiento
> Materia: Gestión del Proceso de Desarrollo de Software · Sep–Dic 2026

---

## 1. Análisis de requisitos del PDF

### 1.1 Requisitos generales (aplicación)

| Requisito | Implicación para el proyecto |
|---|---|
| Objetivo alcanzable / problema real o innovación | La app debe resolver un dolor concreto y demostrable, no ser un CRUD genérico. |
| Backend + frontend + conexión a BD | Arquitectura cliente–servidor con API REST y MySQL. |
| Montado en AWS dentro de un EC2 | Infraestructura reproducible en EC2 (Ubuntu + Docker). |
| Contexto de seguridad | Login, validación de entrada, RBAC, tokens, contraseñas hasheadas, auditoría. |
| Módulos funcionales por rol | Cada rol debe tener pantallas y permisos distintos, no solo un flag. |
| SuperAdmin con CRUDs de catálogos | Panel de administración que alimenta toda la app. |
| Mínimo 2 roles | Se proponen 4 roles para cubrir el flujo completo. |
| UI/UX funcional y atractiva | Design system consistente, responsive, accesible y con pocos pasos por acción. |

### 1.2 Requisitos de la materia (DevOps / infraestructura)

| Requisito | Implicación |
|---|---|
| EC2 con Jenkins, Docker y Git | El servidor debe provisionarse con esas herramientas. |
| **3 proyectos** desplegados con Docker | Se propone descomponer el producto en 3 servicios desplegables independientes. |
| 3 proyectos con pipelines test y prod | Cada repo con su `Jenkinsfile` y jobs separados por ambiente. |
| Pipelines y webhooks bien configurados | GitHub → Jenkins en pushes/PRs a `test` y `prod`. |
| 3 proyectos con su IaC | Dockerfile, compose, Jenkinsfile, `.env.example` y módulo de infraestructura por repo. |
| HTTP interno sin salida a internet del host | Contenedores de app sin puertos publicados; solo Nginx, Jenkins y MySQL exponen puerto. |
| DuckDNS apuntando al EC2 | Dominio dinámico del equipo. |
| Certbot para renovación SSL | Certificado Let's Encrypt con renovación automática. |
| Proxy inverso + HTTPS | Nginx como única entrada HTTP/HTTPS hacia las apps. |
| Acceso externo por dominio y HTTPS | Todo el sistema debe abrirse con `https://<dominio>.duckdns.org`. |
| PWA (opcional, puntos extra) | Frontend instalable y con modo offline visible. |

### 1.3 Requisitos no funcionales

- Todo bajo **HTTPS**.
- **Prohibido reciclar** proyectos de integradoras pasadas.
- Historial de desarrollo **creíble** (commits reales, ramas, PRs).
- Flujo de despliegue: `main` (solo subida inicial) → `develop` → **PR** → `test` → **PR** → `prod`.
- Variables de entorno y credenciales de GitHub administradas como **credentials de Jenkins**.

### 1.4 Puertos permitidos en el Security Group del EC2

| Puerto | Servicio | Exposición |
|---|---|---|
| 80 | Nginx (HTTP → redirección a HTTPS) | Público |
| 443 | Nginx (HTTPS) | Público |
| 8080 | Jenkins | Público (idealmente restringido por IP) |
| 3306 | MySQL | Público pero restringido a IPs conocidas (riesgo alto si se abre a 0.0.0.0/0) |
| 22 | SSH | Solo IP del administrador (no lo exige el PDF, pero es buena práctica) |

> Los contenedores de frontend, API y worker **no publican puertos** en el host; solo son accesibles a través de la red interna de Docker y de Nginx.

---

## 2. Propuesta de aplicación

### 2.1 Nombre y concepto

**SIGEM — Sistema Integral de Gestión de Mantenimiento**

> "Del reporte a la solución, con trazabilidad total."

Plataforma web (PWA) para gestionar solicitudes de mantenimiento, órdenes de trabajo, equipos, responsables y métricas de servicio en una institución (universidad, planta, hospital, empresa).

### 2.2 Problema que resuelve

Hoy muchas áreas reportan fallas por WhatsApp, papel o correo. Esto provoca:

- Solicitudes duplicadas o perdidas.
- Sin responsable ni fecha de atención.
- Sin historial por equipo.
- Sin indicadores (tiempos de respuesta, reincidencias, costos).
- Mantenimiento correctivo permanente en lugar de preventivo.

SIGEM centraliza el ciclo completo: **reporte → asignación → atención → cierre → indicador**, con roles claros y evidencia fotográfica.

### 2.3 Usuarios y roles

| Rol | Descripción | Módulos principales |
|---|---|---|
| **SuperAdmin** | Administra el sistema y los catálogos base. | Usuarios, roles, permisos, catálogos, configuración, auditoría. |
| **Coordinador de Mantenimiento** | Planea, asigna y supervisa el trabajo. | Dashboard, solicitudes, órdenes, planes preventivos, reportes, técnicos. |
| **Técnico** | Atiende órdenes de trabajo. | Mis órdenes, diagnósticos, refacciones, evidencias, cierre. |
| **Solicitante** | Reporta fallas y da seguimiento. | Nueva solicitud, mis solicitudes, comentarios, calificación. |

Cumple y supera el mínimo de 2 roles.

### 2.4 Catálogos administrados por el SuperAdmin

- Roles y permisos.
- Usuarios y áreas/departamentos.
- Ubicaciones (edificios, pisos, laboratorios).
- Tipos de equipo y marcas.
- Estados de equipo.
- Prioridades.
- Estados de solicitud y de orden de trabajo.
- Tipos de mantenimiento (preventivo / correctivo).
- Refacciones y proveedores (fase 2).
- Especialidades técnicas (fase 2).

### 2.5 Flujo principal

1. El **Solicitante** crea una solicitud y adjunta foto.
2. El **Coordinador** valida, prioriza y asigna a un **Técnico**.
3. El **Técnico** atiende, registra diagnóstico, refacciones y evidencias; cierra la orden.
4. El **Solicitante** recibe notificación y califica el servicio.
5. El **Coordinador** consulta KPIs y reportes.
6. El **SuperAdmin** audita y mantiene los catálogos.

### 2.6 Módulos del sistema

- Autenticación y sesión (login, refresh token, recuperación de contraseña).
- Usuarios, roles y permisos.
- Catálogos maestros.
- Inventario de equipos con código QR.
- Solicitudes de mantenimiento.
- Órdenes de trabajo (asignación, diagnóstico, evidencias, cierre).
- Planes de mantenimiento preventivo (calendario).
- Refacciones y proveedores (fase 2).
- Dashboard con KPIs y gráficas.
- Reportes exportables (CSV/PDF).
- Notificaciones (en app y correo).
- Auditoría de acciones.
- PWA: instalación, caché y modo offline.

---

## 3. Arquitectura técnica

### 3.1 Los 3 proyectos desplegables

Para cumplir literalmente el requisito de **3 proyectos con Docker, pipelines e IaC**, el producto se divide en tres servicios independientes:

| # | Proyecto | Responsabilidad | Stack |
|---|---|---|---|
| 1 | `sigem-web` | Frontend PWA (interfaz de todos los roles). | React + Vite + TypeScript + Tailwind + shadcn/ui + React Query |
| 2 | `sigem-api` | API REST, autenticación, RBAC, lógica de negocio. | Node.js + Express + TypeScript + Prisma + MySQL |
| 3 | `sigem-worker` | Notificaciones, recordatorios y escalamiento de SLA. | Node.js + TypeScript + node-cron + Nodemailer |

Infraestructura de apoyo (no cuenta como proyecto de aplicación):

- `mysql` (contenedor MySQL 8).
- `nginx` (proxy inverso y TLS).
- `jenkins` (CI/CD).

> **Nota:** si la materia entiende "3 proyectos" como tres aplicaciones distintas del equipo y no como tres servicios, la misma plantilla de Docker/Jenkins/IaC se replica en las otras apps. Hay que confirmarlo con el docente.

### 3.2 Stack propuesto

**Frontend**
- React 18 + Vite + TypeScript.
- Tailwind CSS + shadcn/ui (design system consistente).
- React Router + React Query + React Hook Form + Zod.
- Recharts para gráficas.
- `vite-plugin-pwa` + Workbox para PWA y offline.
- Vitest + Testing Library.

**Backend**
- Node.js 20 + Express + TypeScript.
- Prisma ORM + MySQL 8.
- JWT (access + refresh), bcrypt/argon2.
- Zod para validación de entrada.
- Helmet, CORS, rate limiting, logger (pino), Swagger/OpenAPI.
- Jest/Vitest + Supertest.

**Worker**
- Node.js + TypeScript.
- `node-cron` + polling a BD (sin Redis, para simplificar).
- Nodemailer (SMTP de prueba: Mailtrap o Gmail app password).

**Base de datos**
- MySQL 8 en contenedor, volumen persistente, migraciones y seeds.

### 3.3 Modelo de datos preliminar

```text
roles, permissions, role_permissions
users, refresh_tokens, password_resets
departments, locations
equipment_types, brands, equipment (con qr_code)
priorities, request_statuses, work_order_statuses, maintenance_types
maintenance_requests, work_orders, maintenance_plans
request_comments, attachments, work_order_parts
spare_parts, suppliers
notifications, audit_logs, ratings
```

Relaciones clave:

- `users` N:1 `roles`; `roles` N:M `permissions`.
- `equipment` N:1 `equipment_types`, `brands`, `locations`.
- `maintenance_requests` N:1 `users` (solicitante), `equipment`, `priorities`, `request_statuses`.
- `work_orders` 1:1 `maintenance_requests`; N:1 `users` (técnico).
- `work_order_parts` N:M entre `work_orders` y `spare_parts`.

### 3.4 API (endpoints principales)

```text
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout
GET    /api/auth/me

GET    /api/users            POST /api/users
GET    /api/roles            POST /api/roles
GET    /api/catalogs/:type   POST /api/catalogs/:type
GET    /api/equipment        POST /api/equipment
GET    /api/requests         POST /api/requests
GET    /api/requests/:id     PATCH /api/requests/:id
POST   /api/requests/:id/assign
GET    /api/work-orders      POST /api/work-orders
PATCH  /api/work-orders/:id  POST /api/work-orders/:id/close
GET    /api/plans            POST /api/plans
GET    /api/reports/kpis
GET    /api/notifications
GET    /api/audit
```

---

## 4. DevOps e infraestructura

### 4.1 EC2

- Ubuntu 22.04 LTS, t3.medium (o t3.small si el presupuesto es limitado).
- Docker Engine + Docker Compose.
- Jenkins LTS en contenedor o instalación nativa.
- Git + GitHub.
- Nginx + Certbot.
- DuckDNS apuntando a la Elastic IP.

### 4.2 Docker

Redes:

- `proxy`: Nginx + `sigem-web` + `sigem-api`.
- `backend`: `sigem-api` + `sigem-worker` + `mysql`.

Exposición:

- `nginx`: 80 y 443 (públicos).
- `jenkins`: 8080 (público o restringido).
- `mysql`: 3306 (restringido por Security Group).
- `sigem-web`, `sigem-api`, `sigem-worker`: **sin puertos publicados**.

### 4.3 Pipelines de Jenkins

Cada uno de los 3 repos tiene:

- `Jenkinsfile` con etapas: checkout → install → lint → test → build → docker build → deploy.
- Pipeline/job de **test** (rama `test`).
- Pipeline/job de **prod** (rama `prod`).
- Webhook de GitHub hacia Jenkins.
- Credenciales en Jenkins: token de GitHub, `.env` de test y `.env` de prod como *Secret File*.

### 4.4 Flujo de ramas

```text
main  ──(solo subida inicial)──►  develop
                                   │
                                   ├── PR ──► test  ──► deploy TEST
                                   │
                                   └── PR ──► prod  ──► deploy PROD
```

- Trabajo diario en ramas `feature/*` con PR a `develop`.
- Promoción `develop → test` por PR.
- Promoción `test → prod` por PR.
- `main` no se vuelve a tocar después de la carga inicial.

### 4.5 Nginx + DuckDNS + Certbot

- Nginx recibe 80/443 y enruta:
  - `/` → `sigem-web`
  - `/api` → `sigem-api`
  - `/jenkins` o puerto 8080 → Jenkins (según configuración).
- DuckDNS actualiza la IP del EC2 con un script/cron y token.
- Certbot obtiene el certificado con `--nginx` y configura renovación automática (`certbot renew` + reload de Nginx).

### 4.6 IaC

- **Terraform**: EC2, Security Group, Elastic IP, key pair, reglas de red.
- **Ansible**: instalación de Docker, Jenkins, Nginx, Certbot y despliegue de stacks.
- **Por proyecto**: `Dockerfile`, `docker-compose.yml`, `Jenkinsfile`, `.env.example` y módulo/roles de despliegue.
-Un directorio/repo `infra` centraliza la infraestructura base; cada proyecto consume sus variables.

### 4.7 Seguridad de red

- Security Group: 80, 443, 8080, 3306 y 22 (SSH restringido).
- MySQL nunca abierto a `0.0.0.0/0`; solo a IPs administrativas.
- Contenedores de app sin puertos publicados.
- HTTPS obligatorio y redirección desde HTTP.
- Backups periódicos de MySQL.

---

## 5. Seguridad de la aplicación

- Login con email/contraseña y hash `bcrypt`/`argon2`.
- **JWT access** de vida corta + **refresh token** revocable.
- RBAC por rol y permiso en backend y frontend.
- Validación de entrada con Zod en todos los endpoints.
- Sanitización y protección contra XSS/SQLi (Prisma + Helmet).
- Rate limiting en login y endpoints sensibles.
- Bloqueo temporal por intentos fallidos.
- Registro de auditoría (quién, qué, cuándo, IP).
- Contraseñas y secretos fuera del repositorio (`.env` + Jenkins credentials).
- HTTPS/HSTS.
- Política de contraseñas y recuperación por correo.
- (Opcional) 2FA para SuperAdmin.

---

## 6. PWA (puntos extra)

- `manifest.json` con iconos y nombre.
- Service worker con Workbox (app shell + caché de catálogos).
- Pantalla/indicador de **modo offline**.
- Borradores de solicitudes guardados en IndexedDB y sincronizados al volver la conexión.
- Instalación en escritorio y móvil.
- Estrategia: `NetworkFirst` para API y `CacheFirst` para assets.

---

## 7. Alcance y roadmap

### 7.1 MVP (imprescindible para la entrega)

- Auth + RBAC + recuperación de contraseña.
- CRUD de usuarios, roles y catálogos principales.
- Inventario de equipos (con QR).
- Solicitudes y órdenes de trabajo con asignación, comentarios y evidencias.
- Dashboard con KPIs básicos.
- Auditoría.
- PWA instalable con aviso offline.
- 3 proyectos con Docker, pipelines test/prod, IaC, HTTPS y dominio.

### 7.2 Fase 2 (si el tiempo alcanza)

- Planes preventivos con calendario.
- Refacciones, proveedores y costos.
- Reportes PDF/CSV.
- Notificaciones por correo y escalamiento de SLA.
- 2FA para SuperAdmin.

### 7.3 Roadmap sugerido (5 sprints de 2 semanas)

| Sprint | Entregable |
|---|---|
| 0 | Repos, EC2, Docker, Jenkins, Nginx, DuckDNS, Certbot, IaC base, flujo de ramas, esqueleto de auth. |
| 1 | Auth completo, usuarios, roles, permisos, catálogos, layout y design system. |
| 2 | Equipos + QR, solicitudes, adjuntos, notificaciones en app. |
| 3 | Órdenes de trabajo, asignación, diagnóstico, cierre, auditoría. |
| 4 | Dashboard, reportes, PWA offline, pruebas, hardening y despliegue a prod. |

---

## 8. Riesgos y decisiones abiertas

| Tema | Riesgo / decisión |
|---|---|
| "3 proyectos" | ¿Son 3 servicios de esta app o 3 aplicaciones distintas? Confirmar con el docente. |
| Alcance | El sistema es amplio; el MVP debe cerrarse y lo demás pasa a fase 2. |
| MySQL en 3306 | Exponerlo es riesgoso; restringir por IP y usar contraseñas fuertes. |
| Jenkins en 8080 | Restringir por IP y usar credenciales robustas. |
| DuckDNS | Dependencia externa; tener plan B de dominio. |
| Certbot | Límites de Let's Encrypt; usar staging durante pruebas. |
| OneDrive | El proyecto está dentro de OneDrive; puede sincronizar `node_modules`, `.git` y contenedores. Se recomienda moverlo a una ruta local o excluir carpetas. |
| Repositorio | Aún no es un repo Git; hay que inicializarlo con `main`, `develop`, `test`, `prod` y `.gitignore`. |

---

## 9. Matriz de cumplimiento

| Requisito del PDF | Cómo lo cumple SIGEM |
|---|---|
| Problema real | Mantenimiento sin trazabilidad → flujo digital completo. |
| Backend + frontend + BD | `sigem-api` + `sigem-web` + MySQL. |
| EC2 + AWS | Terraform + Ansible sobre EC2. |
| Seguridad | JWT, RBAC, validación, hash, rate limit, auditoría. |
| Módulos por rol | 4 roles con módulos y permisos diferenciados. |
| SuperAdmin + catálogos | Panel de catálogos maestros. |
| Mínimo 2 roles | 4 roles. |
| UI/UX | Design system, responsive, accesible, flujos cortos. |
| Jenkins + Docker + Git | 3 repos + Jenkins + Docker + GitHub. |
| 3 proyectos con Docker | web, api y worker. |
| Pipelines test/prod | `Jenkinsfile` + jobs por rama + webhooks. |
| IaC | Terraform + Ansible + Dockerfiles + compose. |
| HTTP interno sin exposición | Solo Nginx/Jenkins/MySQL publican puertos. |
| DuckDNS | Dominio dinámico del equipo. |
| Certbot + HTTPS | Nginx + Let's Encrypt + renovación automática. |
| Proxy inverso | Nginx enruta web, API y Jenkins. |
| PWA (extra) | Instalable + offline + borradores. |
| Flujo de ramas | `main → develop → PR → test → PR → prod`. |
| Credenciales Jenkins | `.env` y tokens como credentials. |

---

## 10. Preguntas para confirmar antes de programar

1. ¿Las dos imágenes que enviaste antes contenían una idea o restricción específica? No pude leerlas; si aplica, compártelas en texto.
2. ¿"3 proyectos" significa 3 servicios de esta app o 3 aplicaciones distintas?
3. ¿Stack preferido? (Node/React es la propuesta; alternativas: Java/Spring, Python/FastAPI, .NET).
4. ¿Cuántos integrantes y cuánto tiempo tienen?
5. ¿Ya existe la EC2, la cuenta AWS y el dominio DuckDNS?
6. ¿La BD debe ser MySQL obligatoriamente? (el PDF menciona 3306/MySQL).
7. ¿Algún tema de negocio que prefieran sobre mantenimiento? (helpdesk, inventario, farmacia, proyectos, etc.).
8. ¿La interfaz en español?
