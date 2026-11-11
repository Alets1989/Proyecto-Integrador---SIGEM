# Evidencias de pruebas

Corte de pruebas: noviembre de 2026.

## Pruebas automatizadas

Comando:

```bash
cd backend
./mvnw test
```

Resultado de la suite `com.sigem.AuthFlowTests`:

```text
Tests run: 6, Failures: 0, Errors: 0, Skipped: 0
```

| Caso | Resultado |
| --- | --- |
| Inicio de sesión válido devuelve token, tipo `Bearer` y usuario. | OK |
| Credenciales inválidas se rechazan con `401`. | OK |
| El panel exige autenticación. | OK |
| Un administrador autenticado obtiene el resumen del panel. | OK |
| Un solicitante no puede listar usuarios (`403`). | OK |
| Un solicitante puede crear una solicitud y recibe folio y estado `PENDING`. | OK |

Configuración de pruebas: perfil `test` con H2 en memoria (`spring.datasource.url=jdbc:h2:mem:sigem-test`) y `ddl-auto=create-drop`, de modo que la suite no depende de la base local.

## Verificación manual de la API

Con el backend en ejecución (`java -jar target/sigem-api-1.0.0.jar`):

| Verificación | Resultado observado |
| --- | --- |
| `GET /api/health` | `{"status":"ok","service":"sigem-api"}` |
| `POST /api/auth/login` con `admin@sigem.local` | Token JWT y rol `Super Administrador`. |
| `GET /api/dashboard/summary` | 8 solicitudes, 4 abiertas, 3 completadas. |
| `GET /api/requests` | 8 solicitudes ordenadas por fecha descendente. |
| `GET /api/catalogs?type=LOCATION` | 5 ubicaciones activas. |
| `GET /api/users` | 6 usuarios de demostración. |
| `GET /api/users` con token de solicitante | `403 Acceso denegado`. |

## Verificación del frontend

Comando:

```bash
cd frontend
npm run build
```

Resultado:

```text
✓ 2079 modules transformed.
✓ built in 26.70s
PWA v0.21.2
precache 11 entries (862.69 KiB)
dist/sw.js
dist/workbox-*.js
```

La compilación ejecuta `tsc --noEmit` antes de Vite, por lo que valida el tipado estricto de toda la aplicación.

## Matriz de permisos verificada

| Acción | SUPER_ADMIN | COORDINATOR | TECHNICIAN | REQUESTER |
| --- | --- | --- | --- | --- |
| Ver panel | Sí | Sí | Sí (asignadas) | Sí (propias) |
| Crear solicitud | Sí | Sí | Sí | Sí |
| Asignar técnico | Sí | Sí | No | No |
| Iniciar solicitud | Sí | Sí | Solo asignada | No |
| Gestionar orden | Sí | Sí | Solo propia | No |
| Usuarios y catálogos | Sí | Usuarios: lectura | No | No |
| Auditoría | Sí | No | No | No |

## Pruebas de interfaz realizadas

- Inicio de sesión con las cuatro cuentas de demostración.
- Visualización del panel con gráficas y datos semilla.
- Alta de solicitud desde el modal y aparición inmediata en la tabla.
- Asignación de técnico desde el detalle de la solicitud.
- Inicio de trabajo, creación de orden, captura de solución y cierre.
- Actualización del estado del equipo a operativo tras el cierre.
- Búsqueda, filtros y exportación CSV en solicitudes y equipos.
- CRUD de catálogos y usuarios con validación de correo duplicado.
- Navegación responsiva, cierre de sesión y persistencia del token.
- Instalación de la PWA desde el navegador compatible.
