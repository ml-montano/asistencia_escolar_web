const test = require('node:test');
const assert = require('node:assert/strict');
const { initializeDatabase, openDatabase } = require('../src/config/database');
const AuthService = require('../src/services/auth.service');
const AttendanceService = require('../src/services/attendance.service');
const LinkRepository = require('../src/repositories/link.repository');
const NotificationRepository = require('../src/repositories/notification.repository');

initializeDatabase({ reset: true });

test('la base SQL crea las siete tablas principales', () => {
  const rows = openDatabase().prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  const names = rows.map(x => x.name).sort();
  assert.deepEqual(names, ['attendance_records', 'audit_logs', 'guardian_students', 'notifications', 'roles', 'students', 'users']);
});

test('los tres usuarios demo autentican con su rol correcto', () => {
  assert.equal(AuthService.authenticate('admin', 'admin123').role_code, 'ADMIN');
  assert.equal(AuthService.authenticate('auxiliar', 'aux123').role_code, 'AUXILIAR');
  assert.equal(AuthService.authenticate('padre', 'padre123').role_code, 'PADRE');
  assert.equal(AuthService.authenticate('admin', 'incorrecta'), null);
});

test('el padre demo solo posee sus estudiantes vinculados', () => {
  const padre = AuthService.authenticate('padre', 'padre123');
  const children = LinkRepository.childrenForGuardian(padre.id);
  assert.equal(children.length, 2);
  assert.equal(LinkRepository.guardianOwnsStudent(padre.id, children[0].id), true);
});

test('registrar asistencia crea una notificación para el apoderado', () => {
  const aux = AuthService.authenticate('auxiliar', 'aux123');
  const padre = AuthService.authenticate('padre', 'padre123');
  const child = LinkRepository.childrenForGuardian(padre.id)[0];
  const before = NotificationRepository.listForUser(padre.id).length;
  const result = AttendanceService.register({ studentId: child.id, type: 'ENTRADA', registeredByUserId: aux.id, method: 'BUSQUEDA', notes: 'Prueba' });
  const after = NotificationRepository.listForUser(padre.id).length;
  assert.equal(result.notificationsCreated, 1);
  assert.equal(after, before + 1);
});
