# 3. Modelamiento de la base de datos

## Diseño conceptual
Entidades principales:

1. **Rol** – define el rango de acceso.
2. **Usuario** – almacena cuentas de administración, auxiliar y padre/apoderado.
3. **Estudiante** – contiene identificación y datos académicos.
4. **Vinculación Apoderado–Estudiante** – resuelve la relación muchos-a-muchos entre padres y estudiantes.
5. **Registro de Asistencia** – representa una entrada o salida.
6. **Notificación** – comunica al padre un registro de asistencia.
7. **Auditoría** – registra acciones relevantes del sistema.

## Relaciones
- Un **Rol** puede tener muchos **Usuarios**.
- Un **Usuario Padre** puede estar vinculado con varios **Estudiantes**.
- Un **Estudiante** puede estar vinculado con varios **Padres / Apoderados**.
- Un **Estudiante** puede tener muchos **Registros de Asistencia**.
- Un **Usuario Auxiliar o Administrador** puede registrar muchas asistencias.
- Un **Registro de Asistencia** puede generar varias **Notificaciones**, una por cada apoderado vinculado.
- Un **Usuario** puede generar muchas entradas de **Auditoría**.

## Diseño lógico resumido
```text
ROLES (1) ──── (N) USERS
USERS (PADRE) (N) ──── (N) STUDENTS       mediante GUARDIAN_STUDENTS
STUDENTS (1) ──── (N) ATTENDANCE_RECORDS
USERS (1) ──── (N) ATTENDANCE_RECORDS     registered_by_user_id
USERS (PADRE) (1) ──── (N) NOTIFICATIONS
ATTENDANCE_RECORDS (1) ──── (N) NOTIFICATIONS
USERS (1) ──── (N) AUDIT_LOGS
```

## Diseño físico
El esquema inicial se encuentra en `database/schema.sql`; las migraciones incrementales `database/migrate-v3.sql` y `database/migrate-v4.sql` completan el diseño final, con claves primarias, foráneas, `CHECK`, `UNIQUE`, índices y triggers protectores.

## Decisiones importantes
- **No se eliminan automáticamente historiales** al desactivar una cuenta o estudiante; se utiliza estado ACTIVO/INACTIVO para preservar trazabilidad.
- La relación padre–estudiante está normalizada en una tabla intermedia y no se deduce por apellidos o nombres.
- La notificación referencia al registro de asistencia exacto que la originó.


## Archivos gráficos preparados
- `diagramas/modelo-conceptual.png`
- `diagramas/modelo-logico.png`
- `diagramas/modelo-fisico.png`
- `diagramas/modelo-fisico.sql`


## Cambios del avance 3: roles y permisos dinamicos

- `roles`: codigo interno estable, nombre y descripcion editables.
- `permissions`: catalogo de 19 acciones implementadas (codigo, modulo, nombre, descripcion).
- `role_permissions`: relacion muchos-a-muchos; administracion puede editarla.
- `schema_migrations`: evita repetir migraciones y restablecer privilegios revocados.

La comprobacion de autorizacion no usa una condicion fija por `role_code`; consulta `role_permissions` en cada acceso.


## Cambios v3.1: administrador principal y bajas lógicas

- `users.is_primary_admin`: distingue a la única cuenta ADMIN principal; índice único parcial impide duplicarla.
- `users.deleted_at`: fecha de baja lógica (cuenta inactiva sin destruir vínculos y asistencia histórica).
- `roles.deleted_at`: fecha de baja de roles sin usuarios vigentes asignados, excepto `ADMIN` que está protegido.
- `protect_primary_admin_update` y `protect_primary_admin_delete`: triggers que impiden desactivar, rebajar o borrar la cuenta principal.
- Solo el administrador principal puede crear, editar o dar de baja roles y usuarios: validación HTTP adicional a RBAC, explicada en `08-administrador-principal.md`.
