# Avance 3 – Cobertura técnica contra la rúbrica

**Esta es una matriz de evidencias, no una afirmación de puntaje.** Las evidencias requieren capturas reales y validación del docente.

| Criterio | Implementado en el código | Evidencia que falta adjuntar |
|---|---|---|
| Librerías (2 pts) | Componente Java `java-report/pom.xml`, clase `ReporteExcel.java`, integración con `src/services/report.service.js` | Compilar con Maven, exportar XLSX real y capturar consola + Excel. La compilación del JAR no está verificada en este entorno |
| Git/GitHub (3 pts) | `.gitignore`, `docs/07-github.md`, proyecto versionable | Crear repositorio GitHub real, commits progresivos y capturas de historial. No se inventaron commits |
| Interfaces (6 pts) | Roles y permisos con creación/edición/baja exclusiva del administrador principal, usuarios editables (nombre/rol/datos)/baja lógica, estudiantes, asistencia, vínculos, notificaciones, historial, auditoría y Excel condicionado a compilación | Ensayar la totalidad de historias de usuario acordadas; capturar pantallas y flujos funcionales |
| Producto final (4 pts) | Capas Node.js/SQLite, módulo Java, migración SQL, RBAC y pruebas | Demostración completa, pruebas negativas, coherencia de diagramas, defensa del código por sus autores |

**Criterio de roles del docente**: la información está normalizada como `roles` → `role_permissions` ← `permissions`; se consulta en backend y la pantalla Roles y permisos modifica vínculos en la BD. El sistema NO crea automáticamente nuevas funcionalidades de programación: permite habilitar/deshabilitar funcionalidades previamente implementadas.

**Limitaciones honestas**: la aplicación no integra Arduino/GSM o lector QR; no forman parte del alcance funcional consignado en el README del avance 2. No afirmar que existen si el proyecto comprometido los incluye. Revisar alcance acordado en clase.

## Pruebas mínimas para mostrar al docente

1. Entrar con ADMIN, abrir Roles y permisos y mostrar los permisos en la tabla `role_permissions`.
2. Crear un nuevo rol de ejemplo con permiso de consulta, asignarlo a un usuario y volver a iniciar sesión.
3. Intentar consultar administración sin permisos: debe responder 403.
4. Editar el rol, quitar la función y demostrar que el acceso queda bloqueado.
5. Compilar Java con Maven, descargar Excel real y mostrar 4 dependencias utilizadas en la clase Java.
6. Mostrar historial real de GitHub; el ZIP por sí solo no lo acredita.


## Evidencia adicional: edición y eliminación administradas

- `database/migrate-v4.sql`: cuenta principal única, campos de baja y triggers de protección.
- `src/app.js` + `src/routes/api.routes.js`: middleware por ruta `primaryAdminOnly` en todas las mutaciones de roles y usuarios.
- `src/services/admin.service.js`: reglas de edición, validaciones y baja lógica sin perder historial.
- `public/assets/js/app.js`: acciones Editar / Eliminar con confirmación, solo visibles para la cuenta principal.
- `tests/project.test.js` y `scripts/smoke-http.js`: pruebas de protección del rol ADMIN, preservación de FK, permisos 403 y revocación de acceso.
