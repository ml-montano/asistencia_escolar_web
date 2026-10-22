const { openDatabase } = require('../config/database');

function create({ recipientUserId, studentId, attendanceRecordId, title, message }) {
  const result = openDatabase().prepare(`
    INSERT INTO notifications (recipient_user_id, student_id, attendance_record_id, title, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(recipientUserId, studentId, attendanceRecordId, title, message);
  return Number(result.lastInsertRowid);
}

function listForUser(userId, limit = 100) {
  return openDatabase().prepare(`
    SELECT n.id, n.title, n.message, n.is_read, n.created_at, n.student_id,
           s.dni, s.first_name, s.last_name, a.type, a.registered_at
    FROM notifications n
    JOIN students s ON s.id=n.student_id
    JOIN attendance_records a ON a.id=n.attendance_record_id
    WHERE n.recipient_user_id=?
    ORDER BY datetime(n.created_at) DESC, n.id DESC
    LIMIT ${Math.min(Number(limit) || 100, 300)}
  `).all(userId);
}

function markRead(id, userId) {
  return openDatabase().prepare(`UPDATE notifications SET is_read=1 WHERE id=? AND recipient_user_id=?`).run(id, userId).changes;
}

function markAllRead(userId) {
  return openDatabase().prepare(`UPDATE notifications SET is_read=1 WHERE recipient_user_id=?`).run(userId).changes;
}

function unreadCount(userId) {
  return openDatabase().prepare(`SELECT COUNT(*) AS total FROM notifications WHERE recipient_user_id=? AND is_read=0`).get(userId).total;
}

module.exports = { create, listForUser, markRead, markAllRead, unreadCount };
