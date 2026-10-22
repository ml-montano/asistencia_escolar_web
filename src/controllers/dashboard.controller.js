const StudentRepository = require('../repositories/student.repository');
const UserRepository = require('../repositories/user.repository');
const LinkRepository = require('../repositories/link.repository');
const AttendanceRepository = require('../repositories/attendance.repository');
const NotificationRepository = require('../repositories/notification.repository');
const { sendJson } = require('../utils/http');

function get(ctx) {
  const role = ctx.user.role_code;
  if (role === 'ADMIN') {
    const today = AttendanceRepository.todayCounts();
    return sendJson(ctx.res, 200, {
      stats: {
        students: StudentRepository.countActive(),
        parents: UserRepository.countActiveByRole('PADRE'),
        auxiliaries: UserRepository.countActiveByRole('AUXILIAR'),
        links: LinkRepository.count(),
        attendanceToday: Number(today.total || 0),
        entriesToday: Number(today.entradas || 0),
        exitsToday: Number(today.salidas || 0)
      }
    });
  }
  if (role === 'AUXILIAR') {
    const today = AttendanceRepository.todayCounts();
    return sendJson(ctx.res, 200, {
      stats: {
        students: StudentRepository.countActive(),
        attendanceToday: Number(today.total || 0),
        entriesToday: Number(today.entradas || 0),
        exitsToday: Number(today.salidas || 0)
      }
    });
  }
  const children = LinkRepository.childrenForGuardian(ctx.user.id);
  const ids = children.map(x => x.id);
  return sendJson(ctx.res, 200, {
    stats: {
      children: children.length,
      attendanceToday: AttendanceRepository.countTodayForStudents(ids),
      unreadNotifications: NotificationRepository.unreadCount(ctx.user.id)
    }
  });
}

module.exports = { get };
