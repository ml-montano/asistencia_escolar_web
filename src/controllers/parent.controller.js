const LinkRepository = require('../repositories/link.repository');
const AttendanceRepository = require('../repositories/attendance.repository');
const NotificationRepository = require('../repositories/notification.repository');
const { sendJson } = require('../utils/http');
const { positiveInt } = require('../utils/validation');

function children(ctx) {
  sendJson(ctx.res, 200, { children: LinkRepository.childrenForGuardian(ctx.user.id) });
}

function attendance(ctx) {
  const studentId = positiveInt(ctx.url.searchParams.get('studentId'), 'Estudiante');
  if (!LinkRepository.guardianOwnsStudent(ctx.user.id, studentId)) {
    const e = new Error('Ese estudiante no está vinculado a tu cuenta.');
    e.statusCode = 403;
    throw e;
  }
  const type = String(ctx.url.searchParams.get('type') || '').toUpperCase();
  const dateFrom = String(ctx.url.searchParams.get('dateFrom') || '');
  const dateTo = String(ctx.url.searchParams.get('dateTo') || '');
  sendJson(ctx.res, 200, { attendance: AttendanceRepository.list({ studentId, type: ['ENTRADA','SALIDA'].includes(type) ? type : '', dateFrom, dateTo, limit: 500 }) });
}

function notifications(ctx) {
  sendJson(ctx.res, 200, { notifications: NotificationRepository.listForUser(ctx.user.id, 150) });
}

function readNotification(ctx) {
  NotificationRepository.markRead(positiveInt(ctx.params.id), ctx.user.id);
  sendJson(ctx.res, 200, { ok: true });
}

function readAllNotifications(ctx) {
  NotificationRepository.markAllRead(ctx.user.id);
  sendJson(ctx.res, 200, { ok: true });
}

module.exports = { children, attendance, notifications, readNotification, readAllNotifications };
