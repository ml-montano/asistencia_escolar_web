-- Migración incremental de v3 a v3.1: gestión exclusiva por el administrador principal.
-- Conserva datos y relaciones: las eliminaciones son bajas lógicas auditables.
BEGIN IMMEDIATE;
ALTER TABLE users ADD COLUMN is_primary_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_primary_admin IN (0,1));
ALTER TABLE users ADD COLUMN deleted_at TEXT;
ALTER TABLE roles ADD COLUMN deleted_at TEXT;
-- Se elige el usuario ADMIN demo, o el ADMIN activo de menor ID en instalaciones previas.
UPDATE users SET is_primary_admin=1 WHERE id=(
  SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id
  WHERE r.code='ADMIN' AND u.status='ACTIVO'
  ORDER BY CASE WHEN u.username='admin' THEN 0 ELSE 1 END,u.id LIMIT 1
);
CREATE UNIQUE INDEX idx_one_primary_admin ON users(is_primary_admin) WHERE is_primary_admin=1;
CREATE INDEX idx_users_deleted ON users(deleted_at);
CREATE INDEX idx_roles_deleted ON roles(deleted_at);
-- Defensa adicional a nivel de datos para evitar perder la cuenta principal.
CREATE TRIGGER protect_primary_admin_update BEFORE UPDATE OF role_id,status,is_primary_admin,deleted_at ON users
WHEN OLD.is_primary_admin=1 AND (NEW.is_primary_admin<>1 OR NEW.status<>'ACTIVO' OR NEW.deleted_at IS NOT NULL OR
  NEW.role_id<>(SELECT id FROM roles WHERE code='ADMIN'))
BEGIN SELECT RAISE(ABORT, 'El administrador principal debe conservar su cuenta y su rol ADMIN.'); END;
CREATE TRIGGER protect_primary_admin_delete BEFORE DELETE ON users WHEN OLD.is_primary_admin=1
BEGIN SELECT RAISE(ABORT, 'No se puede eliminar al administrador principal.'); END;
CREATE TRIGGER protect_admin_role_update BEFORE UPDATE OF deleted_at ON roles
WHEN OLD.code='ADMIN' AND NEW.deleted_at IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'El rol ADMIN no puede darse de baja.'); END;
CREATE TRIGGER protect_admin_role_delete BEFORE DELETE ON roles WHEN OLD.code='ADMIN'
BEGIN SELECT RAISE(ABORT, 'El rol ADMIN no puede eliminarse.'); END;
INSERT INTO schema_migrations(version) VALUES (4);
COMMIT;
