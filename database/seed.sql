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
