# Sistema Web de Asistencia Escolar

Aplicación web para la gestión y control de asistencia escolar con separación de permisos por rol (Padre/Apoderado, Auxiliar y Administración), registro de entradas y salidas, notificaciones internas y bitácora de auditoría.

## Funciones por rol

### Padre / Apoderado
- Visualizar estudiantes vinculados a su cuenta.
- Consultar historial de entradas y salidas.
- Filtrar registros por tipo y rango de fechas.
- Recibir notificaciones internas de asistencia.
- Actualizar correo, teléfono y contraseña.

### Auxiliar
- Buscar estudiantes activos por DNI o nombre.
- Registrar movimientos de ENTRADA o SALIDA.
- Agregar observaciones al registro.
- Consultar historial general de asistencia.
- Actualizar nivel, grado y sección del estudiante.

### Administración
- Acceso completo a las funciones operativas de asistencia.
- Crear y editar cuentas de usuario.
- Asignar roles (`ADMIN`, `AUXILIAR`, `PADRE`).
- Gestionar acceso mediante estados `ACTIVO` / `INACTIVO`.
- Registrar y actualizar estudiantes.
- Vincular apoderados con estudiantes.
- Consultar bitácora de auditoría del sistema.

## Base de datos SQL

El sistema utiliza **SQLite** mediante el módulo nativo `node:sqlite`. El esquema relacional consta de siete tablas:

1. `roles`
2. `users`
3. `students`
4. `guardian_students`
5. `attendance_records`
6. `notifications`
7. `audit_logs`

El esquema completo se encuentra en `database/schema.sql`.

## Estructura del proyecto

```text
public/                Interfaz web (HTML, CSS, JS)
src/controllers/       Controladores HTTP
src/services/          Lógica de negocio
src/repositories/      Consultas SQL y acceso a datos
src/middleware/        Sesiones, CSRF y autorización por rol
database/              Esquema SQL, datos iniciales y base SQLite
tests/                 Pruebas automatizadas
```

## Requisitos

- Windows 10/11, Linux o macOS.
- **Node.js 22.5 o superior** (incluye soporte nativo para `node:sqlite`).

## Ejecución

### En Windows
```text
INICIAR.bat
```

### Desde terminal
```bash
npm run db:init
npm start
```

Servidor disponible en:
```text
http://127.0.0.1:3000
```

## Credenciales de prueba

| Rol | Usuario | Contraseña |
|---|---|---|
| Administración | `admin` | `admin123` |
| Auxiliar | `auxiliar` | `aux123` |
| Padre / Apoderado | `padre` | `padre123` |

## Reiniciar base de datos

```bash
npm run db:init
```

Reconstruye la base de datos local a partir de `database/schema.sql` y `database/seed.sql`.

## Pruebas

```bash
npm test
```

