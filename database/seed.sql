PRAGMA foreign_keys = ON;

INSERT INTO roles (code, name, description) VALUES
('ADMIN', 'Administración', 'Gestiona usuarios, roles, accesos, estudiantes, vínculos y supervisión general.'),
('AUXILIAR', 'Auxiliar', 'Busca estudiantes, registra entradas y salidas y consulta el historial general.'),
('PADRE', 'Padre / Apoderado', 'Consulta hijos vinculados, historial y notificaciones de asistencia.');

INSERT INTO users (
    role_id, username, dni, first_name, last_name, email, phone,
    password_salt, password_hash, status
) VALUES
((SELECT id FROM roles WHERE code='ADMIN'), 'admin', '70000001', 'Administrador', 'General', 'admin@colegio.test', '999111111',
 'salt-admin-2026', '4b6f8b004769d578a50c5e023a63cf4e616d8014582db18908b37f61104109e77c5bac9d9a9b010347953c695239aacaec7a0d875d17d432b7560882002d1afd', 'ACTIVO'),
((SELECT id FROM roles WHERE code='AUXILIAR'), 'auxiliar', '70000002', 'María', 'Auxiliar', 'auxiliar@colegio.test', '999222222',
 'salt-aux-2026', '1fd09cc3d540c34a652f3cec273408e50ca22624b971cb67056ede100ecdf7e9ea73ac5d4a6c0c536b55e64c3ead4f6c7b84bebf21c5ee354b67111e827f4005', 'ACTIVO'),
((SELECT id FROM roles WHERE code='PADRE'), 'padre', '70000003', 'Carlos', 'Pérez', 'padre@colegio.test', '999333333',
 'salt-padre-2026', '3b9e8b119a856d8f5ed5c6916bea7b437914e996e5396db80166620535952e90c47ab14a75a0a231220c10743f62d9ae226c748b84a51eb5c5335234d28f0e4a', 'ACTIVO');

INSERT INTO students (dni, first_name, last_name, level, grade, section, status) VALUES
('71234567', 'Lucía', 'Pérez Torres', 'Secundaria', '3°', 'A', 'ACTIVO'),
('72345678', 'Mateo', 'Pérez Torres', 'Primaria', '6°', 'B', 'ACTIVO'),
('73456789', 'Valentina', 'Ramos Díaz', 'Secundaria', '4°', 'C', 'ACTIVO'),
('74567890', 'Thiago', 'Mendoza León', 'Primaria', '5°', 'A', 'ACTIVO');

INSERT INTO guardian_students (guardian_user_id, student_id, relationship, is_primary)
SELECT u.id, s.id, 'Padre', 1
FROM users u, students s
WHERE u.username='padre' AND s.dni IN ('71234567', '72345678');

INSERT INTO attendance_records (student_id, type, registered_at, registered_by_user_id, method, notes)
SELECT s.id, 'ENTRADA', datetime(date('now','localtime','-1 day') || ' 08:02:00'), u.id, 'BUSQUEDA', 'Registro de ejemplo'
FROM students s, users u WHERE s.dni='71234567' AND u.username='auxiliar';

INSERT INTO attendance_records (student_id, type, registered_at, registered_by_user_id, method, notes)
SELECT s.id, 'SALIDA', datetime(date('now','localtime','-1 day') || ' 13:24:00'), u.id, 'BUSQUEDA', 'Registro de ejemplo'
FROM students s, users u WHERE s.dni='71234567' AND u.username='auxiliar';

INSERT INTO attendance_records (student_id, type, registered_at, registered_by_user_id, method, notes)
SELECT s.id, 'ENTRADA', datetime(date('now','localtime','-1 day') || ' 07:55:00'), u.id, 'BUSQUEDA', 'Registro de ejemplo'
FROM students s, users u WHERE s.dni='72345678' AND u.username='auxiliar';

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
