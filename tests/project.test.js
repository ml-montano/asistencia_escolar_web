const test = require('node:test');
const assert = require('node:assert/strict');
const { initializeDatabase, openDatabase } = require('../src/config/database');
const AuthService = require('../src/services/auth.service');
const AttendanceService = require('../src/services/attendance.service');
const LinkRepository = require('../src/repositories/link.repository');
const NotificationRepository = require('../src/repositories/notification.repository');
const RoleRepository = require('../src/repositories/role.repository');
const AdminService = require('../src/services/admin.service');
const UserRepository = require('../src/repositories/user.repository');
const { requireUser } = require('../src/middleware/session');

initializeDatabase({ reset: true });

test('la base SQL crea diez tablas con RBAC y migración', () => {
  const rows = openDatabase().prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  const names = rows.map(x => x.name).sort();
  assert.deepEqual(names, ['attendance_records', 'audit_logs', 'guardian_students', 'notifications', 'permissions', 'role_permissions', 'roles', 'schema_migrations', 'students', 'users']);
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


test('los permisos predeterminados se consultan en SQLite, no en el código', () => {
  const admin=AuthService.authenticate('admin','admin123');
  const auxiliar=AuthService.authenticate('auxiliar','aux123');
  const padre=AuthService.authenticate('padre','padre123');
  assert.equal(RoleRepository.has(admin.id,'admin.roles.manage'),true);
  assert.equal(RoleRepository.has(auxiliar.id,'attendance.register'),true);
  assert.equal(RoleRepository.has(auxiliar.id,'admin.roles.manage'),false);
  assert.equal(RoleRepository.has(padre.id,'parent.children.view'),true);
  assert.equal(RoleRepository.has(padre.id,'attendance.history.view'),false);
});

test('se crean roles nuevos y los cambios de funciones afectan inmediatamente a sus usuarios', () => {
  const code='SECRETARIA';
  const id=AdminService.saveRole(null,{code,name:'Secretaría',description:'Consulta administrativa',permissionCodes:['dashboard.view','profile.view','admin.users.view']});
  const userId=AdminService.createUser({username:'secretaria',dni:'',firstName:'Rosa',lastName:'Gómez',email:'',phone:'',roleCode:code,status:'ACTIVO',password:'clave123'});
  assert.equal(RoleRepository.has(userId,'admin.users.view'),true);
  assert.equal(RoleRepository.has(userId,'attendance.register'),false);
  const old=RoleRepository.findById(id);
  AdminService.saveRole(id,{name:'Secretaría actualizada',description:old.description,permissionCodes:['dashboard.view','profile.view']});
  assert.equal(RoleRepository.has(userId,'admin.users.view'),false);
  assert.equal(RoleRepository.findByCode(code).name,'Secretaría actualizada');
  assert.equal(AuthService.authenticate('secretaria','clave123').role_code,code);
});

test('no es posible eliminar permisos administrativos fundamentales del rol ADMIN', () => {
  const role=RoleRepository.findByCode('ADMIN');
  assert.throws(()=>AdminService.saveRole(role.id,{name:role.name,description:role.description,permissionCodes:['dashboard.view']}), /debe conservar/);
  assert.equal(RoleRepository.has(1,'admin.roles.manage'),true);
});

test('el catálogo contiene las funciones y su relación es válida', () => {
  const db=openDatabase();
  assert.ok(RoleRepository.permissions().length>=15);
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
});

test('solo existe un administrador principal y la base impide desactivarlo o borrarlo', () => {
  const db=openDatabase();
  const admin=AuthService.authenticate('admin','admin123');
  assert.equal(admin.is_primary_admin,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users WHERE is_primary_admin=1').get().n,1);
  assert.throws(()=>AdminService.updateUser(admin.id,{roleCode:'PADRE',firstName:'Administrador',lastName:'General',status:'ACTIVO'}),/administrador principal/);
  assert.throws(()=>AdminService.updateUser(admin.id,{roleCode:'ADMIN',firstName:'Administrador',lastName:'General',status:'INACTIVO'}),/administrador principal/);
  assert.throws(()=>AdminService.deleteUser(admin.id,admin.id),/administrador principal/);
  assert.throws(()=>db.prepare("UPDATE users SET status='INACTIVO' WHERE id=?").run(admin.id),/administrador principal/);
  assert.throws(()=>db.prepare('DELETE FROM users WHERE id=?').run(admin.id),/administrador principal/);
  assert.throws(()=>db.prepare("UPDATE roles SET deleted_at=datetime('now') WHERE code='ADMIN'").run(),/rol ADMIN/);
});

test('los usuarios pueden editarse y darse de baja sin perder el historial', () => {
  const db=openDatabase();
  const secretaria=UserRepository.findByUsername('secretaria');
  assert.ok(secretaria);
  AdminService.updateUser(secretaria.id,{username:'secretaria_editada',roleCode:'SECRETARIA',firstName:'Rosa',lastName:'Modificada',status:'ACTIVO',email:'',phone:''});
  assert.equal(UserRepository.findByUsername('secretaria'),undefined);
  assert.equal(AuthService.authenticate('secretaria_editada','clave123').id,secretaria.id);
  assert.equal(UserRepository.findById(secretaria.id).last_name,'Modificada');
  const role=RoleRepository.findByCode('SECRETARIA');
  assert.throws(()=>AdminService.deleteRole(role.id),/Primero debes reasignar/);
  const totalBefore=db.prepare('SELECT COUNT(*) AS n FROM audit_logs').get().n;
  AdminService.deleteUser(secretaria.id,1);
  assert.equal(AuthService.authenticate('secretaria_editada','clave123'),null);
  assert.equal(UserRepository.list().some(u=>u.id===secretaria.id),false);
  assert.equal(UserRepository.findById(secretaria.id).status,'INACTIVO');
  assert.ok(UserRepository.findById(secretaria.id).deleted_at);
  assert.throws(()=>AdminService.updateUser(secretaria.id,{roleCode:'SECRETARIA'}),/eliminado/);
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM audit_logs').get().n,totalBefore);
  AdminService.deleteRole(role.id);
  assert.equal(RoleRepository.findByCode('SECRETARIA'),undefined);
  assert.ok(db.prepare('SELECT deleted_at FROM roles WHERE id=?').get(role.id).deleted_at);
  assert.throws(()=>AdminService.saveRole(null,{code:'SECRETARIA',name:'Rol duplicado',description:'prueba',permissionCodes:[]}),/reservado/);
  assert.throws(()=>AdminService.deleteRole(RoleRepository.findByCode('ADMIN').id),/obligatorio/);
});

test('otro usuario con rol ADMIN no se convierte en administrador principal', () => {
  const id=AdminService.createUser({username:'adminsec',dni:'',firstName:'Segundo',lastName:'Administrador',email:'',phone:'',roleCode:'ADMIN',status:'ACTIVO',password:'clave456'});
  const other=UserRepository.findById(id);
  assert.equal(other.role_code,'ADMIN');
  assert.equal(other.is_primary_admin,0);
  assert.equal(RoleRepository.has(id,'admin.users.manage'),true);
});
