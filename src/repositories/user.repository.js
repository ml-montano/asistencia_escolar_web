const { openDatabase } = require('../config/database');

const PUBLIC_FIELDS = `
  u.id, u.username, u.dni, u.first_name, u.last_name,
  (u.first_name || ' ' || u.last_name) AS full_name,
  u.email, u.phone, u.status, u.deleted_at, u.is_primary_admin, u.created_at, u.updated_at,
  r.id AS role_id, r.code AS role_code, r.name AS role_name
`;

function findByUsername(username) {
  return openDatabase().prepare(`
    SELECT ${PUBLIC_FIELDS}, u.password_salt, u.password_hash
    FROM users u JOIN roles r ON r.id=u.role_id
    WHERE u.username=? AND u.deleted_at IS NULL
  `).get(username);
}

function findById(id) {
  return openDatabase().prepare(`
    SELECT ${PUBLIC_FIELDS}
    FROM users u JOIN roles r ON r.id=u.role_id
    WHERE u.id=?
  `).get(id);
}

function list({ role = '', status = '', search = '' } = {}) {
  const db = openDatabase();
  const where = ['u.deleted_at IS NULL'];
  const params = [];
  if (role) { where.push('r.code=?'); params.push(role); }
  if (status) { where.push('u.status=?'); params.push(status); }
  if (search) {
    where.push(`(
      u.username LIKE ? OR u.dni LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ?
      OR (u.first_name || ' ' || u.last_name) LIKE ? OR u.email LIKE ?
    )`);
    const like = `%${search}%`;
    params.push(like, like, like, like, like, like);
  }
  return db.prepare(`
    SELECT ${PUBLIC_FIELDS}
    FROM users u JOIN roles r ON r.id=u.role_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY u.last_name, u.first_name
    LIMIT 300
  `).all(...params);
}

function create(data) {
  const result = openDatabase().prepare(`
    INSERT INTO users (
      role_id, username, dni, first_name, last_name, email, phone,
      password_salt, password_hash, status
    ) VALUES (?, ?, ?, ?, ?, NULLIF(?, ''), ?, ?, ?, ?)
  `).run(
    data.roleId, data.username, data.dni || null, data.firstName, data.lastName,
    data.email || '', data.phone || '', data.passwordSalt, data.passwordHash, data.status || 'ACTIVO'
  );
  return Number(result.lastInsertRowid);
}

function update(id, data) {
  openDatabase().prepare(`
    UPDATE users
    SET username=?, role_id=?, dni=NULLIF(?, ''), first_name=?, last_name=?, email=NULLIF(?, ''),
        phone=?, status=?, updated_at=datetime('now','localtime')
    WHERE id=? AND deleted_at IS NULL
  `).run(data.username, data.roleId, data.dni || '', data.firstName, data.lastName, data.email || '', data.phone || '', data.status, id);
}

function softDelete(id) {
  return openDatabase().prepare(`UPDATE users SET status='INACTIVO',deleted_at=datetime('now','localtime'),
    updated_at=datetime('now','localtime') WHERE id=? AND deleted_at IS NULL AND is_primary_admin=0`).run(id).changes;
}

function updateProfile(id, { email, phone }) {
  openDatabase().prepare(`
    UPDATE users SET email=NULLIF(?, ''), phone=?, updated_at=datetime('now','localtime') WHERE id=?
  `).run(email || '', phone || '', id);
}

function updatePassword(id, salt, hash) {
  openDatabase().prepare(`
    UPDATE users SET password_salt=?, password_hash=?, updated_at=datetime('now','localtime') WHERE id=?
  `).run(salt, hash, id);
}

function getPasswordData(id) {
  return openDatabase().prepare('SELECT password_salt, password_hash FROM users WHERE id=?').get(id);
}

function countActiveByRole(roleCode) {
  return openDatabase().prepare(`
    SELECT COUNT(*) AS total FROM users u JOIN roles r ON r.id=u.role_id
    WHERE u.status='ACTIVO' AND u.deleted_at IS NULL AND r.code=?
  `).get(roleCode).total;
}

module.exports = { findByUsername, findById, list, create, update, updateProfile, updatePassword, getPasswordData, countActiveByRole, softDelete };
