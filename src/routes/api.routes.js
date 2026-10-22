const AuthController = require('../controllers/auth.controller');
const ProfileController = require('../controllers/profile.controller');
const DashboardController = require('../controllers/dashboard.controller');
const ParentController = require('../controllers/parent.controller');
const AttendanceController = require('../controllers/attendance.controller');
const AdminController = require('../controllers/admin.controller');

const routes = [
  { method: 'POST', pattern: '/api/auth/login', handler: AuthController.login, public: true, csrf: false },
  { method: 'GET', pattern: '/api/session', handler: AuthController.sessionInfo, public: true, csrf: false },
  { method: 'POST', pattern: '/api/auth/logout', handler: AuthController.logout, roles: [], csrf: true },

  { method: 'GET', pattern: '/api/profile', handler: ProfileController.get, roles: [], csrf: false },
  { method: 'PATCH', pattern: '/api/profile', handler: ProfileController.update, roles: [], csrf: true },
  { method: 'GET', pattern: '/api/dashboard', handler: DashboardController.get, roles: [], csrf: false },

  { method: 'GET', pattern: '/api/parent/children', handler: ParentController.children, roles: ['PADRE'], csrf: false },
  { method: 'GET', pattern: '/api/parent/attendance', handler: ParentController.attendance, roles: ['PADRE'], csrf: false },
  { method: 'GET', pattern: '/api/parent/notifications', handler: ParentController.notifications, roles: ['PADRE'], csrf: false },
  { method: 'PATCH', pattern: '/api/parent/notifications/:id/read', handler: ParentController.readNotification, roles: ['PADRE'], csrf: true },
  { method: 'PATCH', pattern: '/api/parent/notifications/read-all', handler: ParentController.readAllNotifications, roles: ['PADRE'], csrf: true },

  { method: 'GET', pattern: '/api/students', handler: AttendanceController.students, roles: ['AUXILIAR', 'ADMIN'], csrf: false },
  { method: 'PATCH', pattern: '/api/students/:id/academic', handler: AttendanceController.updateStudentAcademic, roles: ['AUXILIAR', 'ADMIN'], csrf: true },
  { method: 'POST', pattern: '/api/attendance', handler: AttendanceController.register, roles: ['AUXILIAR', 'ADMIN'], csrf: true },
  { method: 'GET', pattern: '/api/attendance', handler: AttendanceController.history, roles: ['AUXILIAR', 'ADMIN'], csrf: false },

  { method: 'GET', pattern: '/api/admin/roles', handler: AdminController.roles, roles: ['ADMIN'], csrf: false },
  { method: 'GET', pattern: '/api/admin/users', handler: AdminController.users, roles: ['ADMIN'], csrf: false },
  { method: 'POST', pattern: '/api/admin/users', handler: AdminController.createUser, roles: ['ADMIN'], csrf: true },
  { method: 'PATCH', pattern: '/api/admin/users/:id', handler: AdminController.updateUser, roles: ['ADMIN'], csrf: true },
  { method: 'GET', pattern: '/api/admin/students', handler: AdminController.students, roles: ['ADMIN'], csrf: false },
  { method: 'POST', pattern: '/api/admin/students', handler: AdminController.createStudent, roles: ['ADMIN'], csrf: true },
  { method: 'PATCH', pattern: '/api/admin/students/:id', handler: AdminController.updateStudent, roles: ['ADMIN'], csrf: true },
  { method: 'GET', pattern: '/api/admin/links', handler: AdminController.links, roles: ['ADMIN'], csrf: false },
  { method: 'POST', pattern: '/api/admin/links', handler: AdminController.createLink, roles: ['ADMIN'], csrf: true },
  { method: 'DELETE', pattern: '/api/admin/links/:id', handler: AdminController.removeLink, roles: ['ADMIN'], csrf: true },
  { method: 'GET', pattern: '/api/admin/audit', handler: AdminController.audit, roles: ['ADMIN'], csrf: false }
];

module.exports = routes;
