const { openDatabase } = require('../config/database');

function create({ userId, action, entityType, entityId, details, ipAddress }) {
  openDatabase().prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId || null, action, entityType, entityId || null, details || '', ipAddress || '');
}

function list({ limit = 250 } = {}) {
  return openDatabase().prepare(`
    SELECT a.id, a.action, a.entity_type, a.entity_id, a.details, a.ip_address, a.created_at,
           COALESCE(u.first_name || ' ' || u.last_name, 'Sistema') AS user_name,
           u.username
    FROM audit_logs a LEFT JOIN users u ON u.id=a.user_id
    ORDER BY datetime(a.created_at) DESC, a.id DESC
    LIMIT ${Math.min(Number(limit) || 250, 500)}
  `).all();
}

module.exports = { create, list };
