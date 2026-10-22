const AuditRepository = require('../repositories/audit.repository');

function writeAudit({ userId = null, action, entityType, entityId = null, details = '', ipAddress = '' }) {
  try {
    AuditRepository.create({ userId, action, entityType, entityId, details, ipAddress });
  } catch (error) {
    console.error('[AUDIT]', error.message);
  }
}

module.exports = { writeAudit };
