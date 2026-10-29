-- Se ejecuta solo una vez al actualizar una instalación del avance 2.
PRAGMA foreign_keys=OFF;
BEGIN IMMEDIATE;
CREATE TABLE roles_new (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 code TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 description TEXT NOT NULL
);
INSERT INTO roles_new(id,code,name,description) SELECT id,code,name,description FROM roles;
DROP TABLE roles;
ALTER TABLE roles_new RENAME TO roles;
CREATE TABLE IF NOT EXISTS permissions (
 code TEXT PRIMARY KEY, module TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS role_permissions (
 role_id INTEGER NOT NULL, permission_code TEXT NOT NULL,
 PRIMARY KEY(role_id,permission_code),
 FOREIGN KEY(role_id) REFERENCES roles(id) ON DELETE CASCADE,
 FOREIGN KEY(permission_code) REFERENCES permissions(code) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_role_permissions_code ON role_permissions(permission_code);
-- Funciones del sistema; se asignan desde la base de datos.
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('dashboard.view','General','Ver inicio','Acceder al panel principal');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('profile.view','Cuenta','Ver perfil','Consultar datos de la cuenta');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('profile.edit','Cuenta','Editar perfil','Cambiar contacto y contraseña');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('parent.children.view','Familia','Consultar hijos','Consultar estudiantes propios y su historial');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('parent.notifications.view','Familia','Consultar notificaciones','Leer avisos de hijos vinculados');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('parent.notifications.manage','Familia','Marcar notificaciones','Marcar avisos como leídos');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('attendance.students.view','Asistencia','Buscar estudiantes','Consultar estudiantes activos');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('attendance.students.academic.edit','Asistencia','Editar datos académicos','Editar nivel grado y sección');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('attendance.register','Asistencia','Registrar asistencia','Registrar entradas y salidas');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('attendance.history.view','Asistencia','Consultar historial general','Consultar asistencia de todos los estudiantes');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.roles.view','Administración','Consultar roles','Ver roles y el catálogo de permisos');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.roles.manage','Administración','Administrar roles','Crear y editar roles y sus permisos');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.users.view','Administración','Consultar usuarios','Ver usuarios y asignaciones de rol');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.users.manage','Administración','Administrar usuarios','Crear y modificar usuarios y sus roles');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.students.view','Administración','Consultar estudiantes','Ver estudiantes en administración');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.students.manage','Administración','Administrar estudiantes','Crear y editar estudiantes');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.links.view','Administración','Consultar vínculos','Ver relaciones apoderado-estudiante');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.links.manage','Administración','Administrar vínculos','Vincular y desvincular apoderados');
INSERT OR IGNORE INTO permissions(code,module,name,description) VALUES ('admin.audit.view','Administración','Consultar auditoría','Ver historial de auditoría');
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'dashboard.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'profile.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'profile.edit' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'attendance.students.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'attendance.students.academic.edit' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'attendance.register' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'attendance.history.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.roles.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.roles.manage' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.users.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.users.manage' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.students.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.students.manage' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.links.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.links.manage' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'admin.audit.view' FROM roles WHERE code='ADMIN';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'dashboard.view' FROM roles WHERE code='AUXILIAR';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'profile.view' FROM roles WHERE code='AUXILIAR';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'profile.edit' FROM roles WHERE code='AUXILIAR';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'attendance.students.view' FROM roles WHERE code='AUXILIAR';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'attendance.students.academic.edit' FROM roles WHERE code='AUXILIAR';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'attendance.register' FROM roles WHERE code='AUXILIAR';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'attendance.history.view' FROM roles WHERE code='AUXILIAR';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'dashboard.view' FROM roles WHERE code='PADRE';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'profile.view' FROM roles WHERE code='PADRE';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'profile.edit' FROM roles WHERE code='PADRE';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'parent.children.view' FROM roles WHERE code='PADRE';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'parent.notifications.view' FROM roles WHERE code='PADRE';
INSERT OR IGNORE INTO role_permissions(role_id, permission_code) SELECT id, 'parent.notifications.manage' FROM roles WHERE code='PADRE';
INSERT OR IGNORE INTO schema_migrations(version) VALUES (3);
COMMIT;
PRAGMA foreign_keys=ON;
