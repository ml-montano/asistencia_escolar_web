const { openDatabase } = require('../config/database');

function list() {
  return openDatabase().prepare(`
    SELECT gs.id, gs.guardian_user_id, gs.student_id, gs.relationship, gs.is_primary,
           (u.first_name || ' ' || u.last_name) AS guardian_name, u.username, u.status AS guardian_status,
           s.dni, s.first_name, s.last_name, s.level, s.grade, s.section, s.status AS student_status
    FROM guardian_students gs
    JOIN users u ON u.id=gs.guardian_user_id
    JOIN students s ON s.id=gs.student_id
    ORDER BY guardian_name, s.last_name, s.first_name
  `).all();
}

function create({ guardianUserId, studentId, relationship, isPrimary }) {
  const result = openDatabase().prepare(`
    INSERT INTO guardian_students (guardian_user_id, student_id, relationship, is_primary)
    VALUES (?, ?, ?, ?)
  `).run(guardianUserId, studentId, relationship, isPrimary ? 1 : 0);
  return Number(result.lastInsertRowid);
}

function remove(id) {
  return openDatabase().prepare('DELETE FROM guardian_students WHERE id=?').run(id).changes;
}

function childrenForGuardian(guardianUserId) {
  return openDatabase().prepare(`
    SELECT s.*, gs.relationship, gs.is_primary
    FROM guardian_students gs JOIN students s ON s.id=gs.student_id
    WHERE gs.guardian_user_id=? AND s.status='ACTIVO'
    ORDER BY s.last_name, s.first_name
  `).all(guardianUserId);
}

function guardianIdsForStudent(studentId) {
  return openDatabase().prepare(`
    SELECT gs.guardian_user_id AS id
    FROM guardian_students gs
    JOIN users u ON u.id=gs.guardian_user_id
    JOIN role_permissions rp ON rp.role_id=u.role_id AND rp.permission_code='parent.notifications.view'
    WHERE gs.student_id=? AND u.status='ACTIVO'
  `).all(studentId).map(row => row.id);
}

function guardianOwnsStudent(guardianUserId, studentId) {
  return !!openDatabase().prepare(`SELECT 1 FROM guardian_students WHERE guardian_user_id=? AND student_id=?`).get(guardianUserId, studentId);
}

function count() {
  return openDatabase().prepare('SELECT COUNT(*) AS total FROM guardian_students').get().total;
}

module.exports = { list, create, remove, childrenForGuardian, guardianIdsForStudent, guardianOwnsStudent, count };
