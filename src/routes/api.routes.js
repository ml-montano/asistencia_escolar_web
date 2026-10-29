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

  { method: 'GET', pattern: '/api/profile', handler: ProfileController.get, permission: 'profile.view', csrf: false },
  { method: 'PATCH', pattern: '/api/profile', handler: ProfileController.update, permission: 'profile.edit', csrf: true },
  { method: 'GET', pattern: '/api/dashboard', handler: DashboardController.get, permission: 'dashboard.view', csrf: false },

  { method: 'GET', pattern: '/api/parent/children', handler: ParentController.children, permission: 'parent.children.view', csrf: false },
  { method: 'GET', pattern: '/api/parent/attendance', handler: ParentController.attendance, permission: 'parent.children.view', csrf: false },
  { method: 'GET', pattern: '/api/parent/notifications', handler: ParentController.notifications, permission: 'parent.notifications.view', csrf: false },
  { method: 'PATCH', pattern: '/api/parent/notifications/:id/read', handler: ParentController.readNotification, permission: 'parent.notifications.manage', csrf: true },
  { method: 'PATCH', pattern: '/api/parent/notifications/read-all', handler: ParentController.readAllNotifications, permission: 'parent.notifications.manage', csrf: true },

  { method: 'GET', pattern: '/api/students', handler: AttendanceController.students, permission: 'attendance.students.view', csrf: false },
  { method: 'PATCH', pattern: '/api/students/:id/academic', handler: AttendanceController.updateStudentAcademic, permission: 'attendance.students.academic.edit', csrf: true },
  { method: 'POST', pattern: '/api/attendance', handler: AttendanceController.register, permission: 'attendance.register', csrf: true },
  { method: 'GET', pattern: '/api/attendance', handler: AttendanceController.history, permission: 'attendance.history.view', csrf: false },
  { method: 'GET', pattern: '/api/attendance/export.xlsx', handler: AttendanceController.exportExcel, permission: 'attendance.history.view', csrf: false },

  { method: 'GET', pattern: '/api/admin/roles', handler: AdminController.roles, permission: 'admin.roles.view', csrf: false },
  { method: 'GET', pattern: '/api/admin/permissions', handler: AdminController.permissions, permission: 'admin.roles.view', csrf: false },
  { method: 'POST', pattern: '/api/admin/roles', handler: AdminController.createRole, permission: 'admin.roles.manage', primaryAdminOnly: true, csrf: true },
  { method: 'PATCH', pattern: '/api/admin/roles/:id', handler: AdminController.updateRole, permission: 'admin.roles.manage', primaryAdminOnly: true, csrf: true },
  { method: 'DELETE', pattern: '/api/admin/roles/:id', handler: AdminController.deleteRole, permission: 'admin.roles.manage', primaryAdminOnly: true, csrf: true },
  { method: 'GET', pattern: '/api/admin/user-roles', handler: AdminController.userRoles, permission: 'admin.users.view', csrf: false },
  { method: 'GET', pattern: '/api/admin/guardians', handler: AdminController.guardians, permission: 'admin.links.view', csrf: false },
  { method: 'GET', pattern: '/api/admin/link-students', handler: AdminController.linkStudents, permission: 'admin.links.view', csrf: false },
  { method: 'GET', pattern: '/api/admin/users', handler: AdminController.users, permission: 'admin.users.view', csrf: false },
  { method: 'POST', pattern: '/api/admin/users', handler: AdminController.createUser, permission: 'admin.users.manage', primaryAdminOnly: true, csrf: true },
  { method: 'PATCH', pattern: '/api/admin/users/:id', handler: AdminController.updateUser, permission: 'admin.users.manage', primaryAdminOnly: true, csrf: true },
  { method: 'DELETE', pattern: '/api/admin/users/:id', handler: AdminController.deleteUser, permission: 'admin.users.manage', primaryAdminOnly: true, csrf: true },
  { method: 'GET', pattern: '/api/admin/students', handler: AdminController.students, permission: 'admin.students.view', csrf: false },
  { method: 'POST', pattern: '/api/admin/students', handler: AdminController.createStudent, permission: 'admin.students.manage', csrf: true },
  { method: 'PATCH', pattern: '/api/admin/students/:id', handler: AdminController.updateStudent, permission: 'admin.students.manage', csrf: true },
  { method: 'GET', pattern: '/api/admin/links', handler: AdminController.links, permission: 'admin.links.view', csrf: false },
  { method: 'POST', pattern: '/api/admin/links', handler: AdminController.createLink, permission: 'admin.links.manage', csrf: true },
  { method: 'DELETE', pattern: '/api/admin/links/:id', handler: AdminController.removeLink, permission: 'admin.links.manage', csrf: true },
  { method: 'GET', pattern: '/api/admin/audit', handler: AdminController.audit, permission: 'admin.audit.view', csrf: false }
];

module.exports = routes;
