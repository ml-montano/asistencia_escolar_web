# Regla de negocio — Administrador principal (avance 3, v3.1)

**Actor autorizado:** usuario principal marcado en `users.is_primary_admin=1`; al migrar la cuenta `admin` tiene preferencia si es ADMIN activo. No equivale a pertenecer al rol `ADMIN`.

| Operación | Administrador principal | Otros usuarios (incluso ADMIN) |
|---|---|---|
| Crear, editar o dar de baja usuarios | Sí | No (HTTP 403) |
| Crear, editar o dar de baja roles y permisos | Sí | No (HTTP 403) |
| Dar de baja la cuenta principal o desactivarla | No, protegida | No |
| Eliminar el rol ADMIN | No, protegido | No |
| Eliminar un rol con usuarios vigentes asignados | No, primero reasignar / dar de baja | No |
| Editar datos de contacto propios en Perfil | Sí | Sí, si su rol lo permite |

## Base de datos y trazabilidad

- Migración incremental `database/migrate-v4.sql` incorpora columnas `users.is_primary_admin`, `users.deleted_at`, `roles.deleted_at`, índice único de principal y triggers protectores.
- Bajas lógicas, no destrucción física: conservan claves foráneas y el historial de asistencias y auditoría. Los usuarios dados de baja dejan de iniciar sesión y de aparecer en el listado; las sesiones abiertas pierden acceso automáticamente al consultar el servidor.
- Los roles dados de baja se excluyen de los selectores, pero no se borran asignaciones de usuarios históricos.
- Cada alta, edición y baja genera un evento en `audit_logs`.
- Control **desde servidor**: en rutas `POST/PATCH/DELETE /api/admin/users*` y `/api/admin/roles*` se requiere permiso + `primaryAdminOnly`, además de CSRF. Ocultar botones en UI no es protección suficiente.

## Demostración sugerida

1. Entrar como `admin` y crear un rol `SECRETARIA`, asignar permisos y editar descripción.
2. Crear un usuario con ese rol, cambiar sus datos y rol; verificar cambios en SQLite.
3. Intentar eliminar `SECRETARIA` antes de reasignar al usuario: devuelve `409`.
4. Dar de baja al usuario: desaparece del listado y deja de autenticar.
5. Dar de baja al rol: desaparece del catálogo y se conserva la referencia histórica.
6. Intentar desactivar o eliminar al administrador principal: denegado.
7. Entrar con un segundo usuario ADMIN; intentar usar `PATCH /api/admin/users/:id` y `DELETE /api/admin/roles/:id` con CSRF válido: `403`, incluso si tiene permiso de rol.
