# Sistema Web de Asistencia Escolar – Avance 3 (v3.1)

Proyecto académico funcional inspirado en la estructura de proyectos integradores: problema → requisitos → procesos → clases → base de datos → arquitectura → implementación.

La aplicación **no intenta replicar Tutor-Net ni ReTech**. Toma como referencia su forma de organizar el desarrollo y la documentación, pero el dominio y el modelo de datos son propios del control de asistencia escolar.

## Funciones por rol

### Padre / Apoderado
- Ver únicamente estudiantes vinculados a su cuenta.
- Consultar historial de entradas y salidas.
- Filtrar por tipo y fecha.
- Recibir notificaciones internas de asistencia.
- Actualizar correo, teléfono y contraseña.

### Auxiliar
- Buscar estudiantes activos por DNI o nombre.
- Registrar ENTRADA o SALIDA.
- Agregar observación opcional.
- Consultar historial general.
- Editar únicamente nivel, grado y sección.

### Administrador principal
- Exclusividad de alta, edición y eliminación lógica de usuarios y roles.
- No puede eliminar su propia cuenta, desactivarse ni dejar de ser ADMIN.

### Administración
- Todas las funciones operativas de asistencia.
- Crear y editar usuarios.
- Asignar rol ADMIN, AUXILIAR o PADRE.
- Dar o quitar acceso mediante estado ACTIVO/INACTIVO.
- Crear y editar estudiantes.
- Vincular padres/apoderados con estudiantes.
- Consultar auditoría.

## Funcionalidad nueva del avance 3

- **RBAC en SQLite**: 19 funciones catalogadas en `permissions`, asignadas a roles mediante `role_permissions`.
- **Administrador principal exclusivo**: el usuario `admin` (o, en una base migrada sin ese usuario, el ADMIN activo más antiguo) se identifica mediante `users.is_primary_admin`; únicamente él crea, edita o elimina roles y usuarios. El servidor verifica esta condición incluso si otro rol recibe permisos administrativos.
- **Edición y eliminación de usuarios**: botones *Editar* (incluye nombre de usuario, datos, rol y contraseña) y *Eliminar* en el módulo Usuarios. La eliminación es una **baja lógica** (`users.deleted_at`, estado INACTIVO) para conservar asistencias, vínculos y auditorías; revoca de inmediato el acceso. No se puede eliminar ni desactivar al administrador principal.
- **Edición y eliminación de roles**: botón *Editar* y *Eliminar* en Roles y permisos. La baja se conserva en `roles.deleted_at`; solo es posible cuando no haya usuarios vigentes asignados y nunca para el rol `ADMIN`.
- **Rol editable**: administración puede crear roles, actualizar nombre/descripcion y editar privilegios por casillas desde la aplicación. El código del rol queda estable para no romper referencias.
- **Protección en backend**: cada endpoint verifica permisos consultando SQLite **en cada solicitud**. Quitar un permiso produce acceso 403 de inmediato (el menú se actualiza al entrar nuevamente).
- **Migraciones no destructivas**: v3 y v4 se aplican una sola vez para preservar usuarios, asistencias y vínculos.
- **Migración no destructiva**: al iniciar v3 sobre una base v2 se conservan usuarios, asistencias, notificaciones y vínculos. La migración `database/migrate-v3.sql` se ejecuta una sola vez.
- **Reportes Excel**: módulo adicional Java en `java-report/`, utiliza Google Guava, Apache POI, Apache Commons CSV y Logback; requiere compilarlo con **JDK 21 y Maven** antes de usar el botón de exportación.
- **Control de cambios**: se incluye guía de Git/GitHub y una plantilla de evidencia; los commits deben realizarlos los estudiantes, no están simulados en este ZIP.

Para construir los reportes:

```bash
cd java-report
mvn -B clean package
cd ..
npm start
```

Nota: el motor Java no viene compilado; la navegación y los módulos web funcionan sin Maven. El botón Exportar Excel responde con un mensaje de configuración hasta que exista el JAR.

## Base de datos SQL

Se utiliza **SQLite** con SQL relacional. La base está normalizada alrededor de diez tablas (siete del dominio + tres de autorización y migración):

1. `roles`
2. `users`
3. `students`
4. `guardian_students`
5. `attendance_records`
6. `notifications`
7. `audit_logs`
8. `permissions`
9. `role_permissions`
10. `schema_migrations`

El diseño físico base está en `database/schema.sql` y sus cambios incrementales en `database/migrate-v3.sql` y `database/migrate-v4.sql` y el diagrama listo para informe en `docs/diagramas/modelo-entidad-relacion.png`.

## Arquitectura

```text
public/                Interfaz web
src/controllers/       Controladores HTTP
src/services/          Reglas de negocio
src/repositories/      Acceso a datos / SQL
src/middleware/        Sesiones y autorización
database/              Esquema y datos SQL
docs/                  Material para el informe
```

## Requisitos

- Windows 10/11, Linux o macOS.
- **Node.js 22.5 o superior** porque se utiliza `node:sqlite`.
- No requiere MySQL ni XAMPP. El módulo web no necesita paquetes NPM externos; los reportes XLSX requieren JDK 21, Maven y conexión para resolver dependencias.

## Inicio rápido

### Windows
Ejecuta:

```text
INICIAR.bat
```

### Terminal de VS Code

```bash
npm run db:init
npm start
```

Luego abre:

```text
http://127.0.0.1:3000
```

## Usuarios de prueba

| Rol | Usuario | Contraseña |
|---|---|---|
| Administración | `admin` | `admin123` |
| Auxiliar | `auxiliar` | `aux123` |
| Padre / Apoderado | `padre` | `padre123` |

## Reiniciar la base de datos

```bash
npm run db:init
```

**Advertencia:** esto elimina la base local anterior y la vuelve a crear con `schema.sql` + `seed.sql`.

## Pruebas

Ejecutar `npm test` para los 8 casos automatizados; `npm run smoke:api` realiza un ensayo real de login y autorización HTTP 403/200. Los resultados de los 8 casos se guardaron en `docs/evidencias/pruebas-automatizadas.txt`.


```bash
npm test
```

Las pruebas verifican creación de tablas, autenticación de los tres roles, vínculos familiares y generación automática de notificaciones al registrar asistencia.

## Documentación incluida para el informe

En `docs/` encontrarás:

- `01-requerimientos.md`
- `02-arquitectura.md`
- `03-modelo-datos.md`
- `04-flujos.md`
- `05-guia-informe.md`

Y en `docs/diagramas/`:

- `modelo-er-avance3.png` (modelo relacional completo actualizado)
- `roles-permisos-avance3.png` (nuevo esquema RBAC)
- `arquitectura-avance3.png` (Node.js + Java)
- `modelo-conceptual.png`
- `modelo-logico.png`
- `modelo-fisico.png`
- `modelo-fisico.sql`
- `modelo-entidad-relacion.png` (versión lógica detallada)
- `diagrama-clases.png`
- `arquitectura.png`
- `flujo-as-is.png`
- `flujo-to-be.png`
- los archivos `.dot` editables de cada diagrama.

## Decisiones de diseño importantes

- Los permisos se comprueban en el backend y no solo en la interfaz.
- No se eliminan historiales al quitar acceso; se usa estado ACTIVO/INACTIVO.
- Los padres no se deducen por nombre o apellido: existe una tabla de vinculación explícita.
- Cada asistencia conserva quién la registró, cuándo, el método y la observación.
- Cada registro puede generar una notificación a todos los apoderados vinculados.
- Las operaciones administrativas relevantes quedan en auditoría.

## Alcance actual

Esta versión es un prototipo académico completo para demostrar la estructura del sistema. No incluye lector QR/código de barras, SMS GSM, importación masiva de Excel, despliegue en nube ni integración con sistemas institucionales externos. Esas funciones pueden incorporarse como iteraciones futuras sin alterar el núcleo relacional.

### Diagramas anteriores
Las imágenes de modelo lógico y clases preexistentes representan el alcance del **avance 2**. Para explicar los cambios de seguridad y la arquitectura en el avance 3 usar prioritariamente `roles-permisos-avance3.png`, `arquitectura-avance3.png` y el SQL actualizado `modelo-fisico.sql`. Se incluye también `modelo-er-avance3.png`, el diagrama relacional general actualizado.
