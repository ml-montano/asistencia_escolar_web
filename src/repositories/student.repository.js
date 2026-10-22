const { openDatabase } = require('../config/database');

function findById(id) {
  return openDatabase().prepare('SELECT * FROM students WHERE id=?').get(id);
}

function list({ search = '', status = '', limit = 300 } = {}) {
  const where = [];
  const params = [];
  if (status) { where.push('status=?'); params.push(status); }
  if (search) {
    where.push(`(dni LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR (first_name || ' ' || last_name) LIKE ? OR grade LIKE ? OR section LIKE ?)`);
    const like = `%${search}%`;
    params.push(like, like, like, like, like, like);
  }
  return openDatabase().prepare(`
    SELECT * FROM students
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY last_name, first_name
    LIMIT ${Math.min(Number(limit) || 300, 500)}
  `).all(...params);
}

function create(data) {
  const result = openDatabase().prepare(`
    INSERT INTO students (dni, first_name, last_name, level, grade, section, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(data.dni, data.firstName, data.lastName, data.level || '', data.grade || '', data.section || '', data.status || 'ACTIVO');
  return Number(result.lastInsertRowid);
}

function update(id, data) {
  openDatabase().prepare(`
    UPDATE students
    SET dni=?, first_name=?, last_name=?, level=?, grade=?, section=?, status=?, updated_at=datetime('now','localtime')
    WHERE id=?
  `).run(data.dni, data.firstName, data.lastName, data.level || '', data.grade || '', data.section || '', data.status, id);
}

function updateAcademic(id, data) {
  openDatabase().prepare(`
    UPDATE students SET level=?, grade=?, section=?, updated_at=datetime('now','localtime') WHERE id=?
  `).run(data.level || '', data.grade || '', data.section || '', id);
}

function countActive() {
  return openDatabase().prepare("SELECT COUNT(*) AS total FROM students WHERE status='ACTIVO'").get().total;
}

module.exports = { findById, list, create, update, updateAcademic, countActive };
