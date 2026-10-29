const { openDatabase, transaction } = require('../config/database');

function list() {
  return openDatabase().prepare(`SELECT r.id,r.code,r.name,r.description,
    (SELECT COUNT(*) FROM users u WHERE u.role_id=r.id AND u.deleted_at IS NULL) AS users_count
    FROM roles r WHERE r.deleted_at IS NULL ORDER BY r.id`).all();
}
function findByCode(code) {
  return openDatabase().prepare('SELECT id,code,name,description FROM roles WHERE code=? AND deleted_at IS NULL').get(code);
}
function codeExists(code) {
  return !!openDatabase().prepare("SELECT 1 FROM roles WHERE code=?").get(code);
}
function findById(id) {
  return openDatabase().prepare('SELECT id,code,name,description FROM roles WHERE id=? AND deleted_at IS NULL').get(id);
}
function permissions() {
  return openDatabase().prepare('SELECT code,module,name,description FROM permissions ORDER BY module,name').all();
}
function forRole(roleId) {
  return openDatabase().prepare('SELECT permission_code FROM role_permissions WHERE role_id=? ORDER BY permission_code').all(roleId).map(x => x.permission_code);
}
function forUser(userId) {
  return openDatabase().prepare(`SELECT rp.permission_code AS code FROM users u
    JOIN role_permissions rp ON rp.role_id=u.role_id WHERE u.id=? AND u.status='ACTIVO' AND u.deleted_at IS NULL`).all(userId).map(x => x.code);
}
function has(userId, permissionCode) {
  return !!openDatabase().prepare(`SELECT 1 FROM users u
    JOIN role_permissions rp ON rp.role_id=u.role_id
    WHERE u.id=? AND u.status='ACTIVO' AND u.deleted_at IS NULL AND rp.permission_code=?`).get(userId, permissionCode);
}
function softDelete(id) {
  return transaction(db => {
    const role=db.prepare('SELECT id,code FROM roles WHERE id=? AND deleted_at IS NULL').get(id);
    if (!role) return 0;
    if (role.code==='ADMIN') return -1;
    const count=db.prepare('SELECT COUNT(*) AS total FROM users WHERE role_id=? AND deleted_at IS NULL').get(id).total;
    if (count) return -2;
    return db.prepare("UPDATE roles SET deleted_at=datetime('now','localtime') WHERE id=? AND deleted_at IS NULL").run(id).changes;
  });
}
function save({ id = null, code, name, description, permissionCodes }) {
  return transaction(db => {
    let roleId=id;
    if (id) db.prepare('UPDATE roles SET name=?,description=? WHERE id=?').run(name,description,id);
    else roleId=Number(db.prepare('INSERT INTO roles(code,name,description) VALUES (?,?,?)').run(code,name,description).lastInsertRowid);
    db.prepare('DELETE FROM role_permissions WHERE role_id=?').run(roleId);
    const insert=db.prepare('INSERT INTO role_permissions(role_id,permission_code) VALUES (?,?)');
    for (const perm of permissionCodes) insert.run(roleId,perm);
    return roleId;
  });
}
module.exports={list,findByCode,findById,codeExists,permissions,forRole,forUser,has,save,softDelete};
