const { openDatabase } = require('../config/database');

const SELECT_BASE = `
  SELECT a.id, a.student_id, a.type, a.registered_at, a.method, a.notes,
         s.dni, s.first_name, s.last_name, s.level, s.grade, s.section,
         (u.first_name || ' ' || u.last_name) AS registered_by_name,
         u.id AS registered_by_user_id
  FROM attendance_records a
  JOIN students s ON s.id=a.student_id
  JOIN users u ON u.id=a.registered_by_user_id
`;

function create({ studentId, type, registeredByUserId, method, notes }) {
  const result = openDatabase().prepare(`
    INSERT INTO attendance_records (student_id, type, registered_by_user_id, method, notes)
    VALUES (?, ?, ?, ?, ?)
  `).run(studentId, type, registeredByUserId, method, notes || '');
  return Number(result.lastInsertRowid);
}

function findById(id) {
  return openDatabase().prepare(`${SELECT_BASE} WHERE a.id=?`).get(id);
}

function list({ search = '', type = '', dateFrom = '', dateTo = '', studentId = null, limit = 400 } = {}) {
  const where = [];
  const params = [];
  if (studentId) { where.push('a.student_id=?'); params.push(studentId); }
  if (type) { where.push('a.type=?'); params.push(type); }
  if (dateFrom) { where.push("date(a.registered_at) >= date(?)"); params.push(dateFrom); }
  if (dateTo) { where.push("date(a.registered_at) <= date(?)"); params.push(dateTo); }
  if (search) {
    where.push(`(s.dni LIKE ? OR s.first_name LIKE ? OR s.last_name LIKE ? OR (s.first_name || ' ' || s.last_name) LIKE ?)`);
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  return openDatabase().prepare(`
    ${SELECT_BASE}
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY datetime(a.registered_at) DESC, a.id DESC
    LIMIT ${Math.min(Number(limit) || 400, 1000)}
  `).all(...params);
}

function todayCounts() {
  return openDatabase().prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN type='ENTRADA' THEN 1 ELSE 0 END) AS entradas,
      SUM(CASE WHEN type='SALIDA' THEN 1 ELSE 0 END) AS salidas
    FROM attendance_records
    WHERE date(registered_at)=date('now','localtime')
  `).get();
}

function countTodayForStudents(studentIds) {
  if (!studentIds.length) return 0;
  const marks = studentIds.map(() => '?').join(',');
  return openDatabase().prepare(`
    SELECT COUNT(*) AS total FROM attendance_records
    WHERE student_id IN (${marks}) AND date(registered_at)=date('now','localtime')
  `).get(...studentIds).total;
}

module.exports = { create, findById, list, todayCounts, countTodayForStudents };
