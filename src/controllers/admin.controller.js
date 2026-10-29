const AdminService = require('../services/admin.service');
const RoleRepository = require('../repositories/role.repository');
const UserRepository = require('../repositories/user.repository');
const StudentRepository = require('../repositories/student.repository');
const LinkRepository = require('../repositories/link.repository');
const AuditRepository = require('../repositories/audit.repository');
const { readJson, sendJson, clientIp } = require('../utils/http');
const { text, positiveInt } = require('../utils/validation');
const { writeAudit } = require('../utils/audit');

function roles(ctx) {
  sendJson(ctx.res, 200, { roles: RoleRepository.list().map(r => ({...r, permissionCodes: RoleRepository.forRole(r.id)})) });
}
function permissions(ctx) { sendJson(ctx.res, 200, { permissions: RoleRepository.permissions() }); }
async function createRole(ctx) {
  const id=AdminService.saveRole(null, await readJson(ctx.req));
  writeAudit({userId:ctx.user.id,action:'CREAR_ROL',entityType:'ROLE',entityId:id,details:'Rol y permisos creados',ipAddress:clientIp(ctx.req)});
  sendJson(ctx.res,201,{ok:true,role:RoleRepository.findById(id)});
}
async function updateRole(ctx) {
  const id=positiveInt(ctx.params.id,'Rol');
  AdminService.saveRole(id, await readJson(ctx.req));
  writeAudit({userId:ctx.user.id,action:'ACTUALIZAR_ROL',entityType:'ROLE',entityId:id,details:'Rol y permisos modificados',ipAddress:clientIp(ctx.req)});
  sendJson(ctx.res,200,{ok:true,role:RoleRepository.findById(id)});
}

function deleteRole(ctx) {
  const id=positiveInt(ctx.params.id,'Rol');
  AdminService.deleteRole(id);
  writeAudit({userId:ctx.user.id,action:'ELIMINAR_ROL',entityType:'ROLE',entityId:id,details:'Rol dado de baja sin borrar historial',ipAddress:clientIp(ctx.req)});
  sendJson(ctx.res,200,{ok:true});
}

function userRoles(ctx) { sendJson(ctx.res, 200, {roles: RoleRepository.list()}); }
function linkStudents(ctx) {
  sendJson(ctx.res,200,{students:StudentRepository.list({status:'ACTIVO',limit:400})});
}
function guardians(ctx) {
  const users = UserRepository.list({status:'ACTIVO'}).filter(u => RoleRepository.has(u.id,'parent.children.view'));
  sendJson(ctx.res,200,{users});
}
function users(ctx) {
  const role = String(ctx.url.searchParams.get('role') || '').toUpperCase();
  const status = String(ctx.url.searchParams.get('status') || '').toUpperCase();
  const search = text(ctx.url.searchParams.get('search'), 80);
  sendJson(ctx.res, 200, { users: UserRepository.list({ role, status, search }) });
}

async function createUser(ctx) {
  const id = AdminService.createUser(await readJson(ctx.req));
  writeAudit({ userId: ctx.user.id, action: 'CREAR_USUARIO', entityType: 'USER', entityId: id, details: 'Usuario creado desde administración', ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 201, { ok: true, user: UserRepository.findById(id) });
}

async function updateUser(ctx) {
  const id = positiveInt(ctx.params.id, 'Usuario');
  if (id === ctx.user.id) {
    const body = await readJson(ctx.req);
    if (String(body.status || 'ACTIVO').toUpperCase() !== 'ACTIVO' || String(body.roleCode || 'ADMIN').toUpperCase() !== 'ADMIN') {
      const e = new Error('No puedes quitarte el acceso ni cambiar tu propio rol administrativo desde esta pantalla.');
      e.statusCode = 400;
      throw e;
    }
    AdminService.updateUser(id, body);
  } else {
    AdminService.updateUser(id, await readJson(ctx.req));
  }
  writeAudit({ userId: ctx.user.id, action: 'ACTUALIZAR_USUARIO', entityType: 'USER', entityId: id, details: 'Rol, acceso o datos actualizados', ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 200, { ok: true, user: UserRepository.findById(id) });
}

function deleteUser(ctx) {
  const id=positiveInt(ctx.params.id,'Usuario');
  AdminService.deleteUser(id,ctx.user.id);
  writeAudit({userId:ctx.user.id,action:'ELIMINAR_USUARIO',entityType:'USER',entityId:id,details:'Cuenta desactivada y archivada; historial preservado',ipAddress:clientIp(ctx.req)});
  sendJson(ctx.res,200,{ok:true});
}

function students(ctx) {
  sendJson(ctx.res, 200, { students: StudentRepository.list({ search: text(ctx.url.searchParams.get('search'), 80), status: String(ctx.url.searchParams.get('status') || '').toUpperCase(), limit: 400 }) });
}

async function createStudent(ctx) {
  const id = AdminService.createStudent(await readJson(ctx.req));
  writeAudit({ userId: ctx.user.id, action: 'CREAR_ESTUDIANTE', entityType: 'STUDENT', entityId: id, details: 'Estudiante creado', ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 201, { ok: true, student: StudentRepository.findById(id) });
}

async function updateStudent(ctx) {
  const id = positiveInt(ctx.params.id, 'Estudiante');
  AdminService.updateStudent(id, await readJson(ctx.req));
  writeAudit({ userId: ctx.user.id, action: 'ACTUALIZAR_ESTUDIANTE', entityType: 'STUDENT', entityId: id, details: 'Datos del estudiante actualizados', ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 200, { ok: true, student: StudentRepository.findById(id) });
}

function links(ctx) { sendJson(ctx.res, 200, { links: LinkRepository.list() }); }

async function createLink(ctx) {
  const id = AdminService.createLink(await readJson(ctx.req));
  writeAudit({ userId: ctx.user.id, action: 'VINCULAR_ESTUDIANTE', entityType: 'GUARDIAN_STUDENT', entityId: id, details: 'Padre / apoderado vinculado a estudiante', ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 201, { ok: true, id });
}

function removeLink(ctx) {
  const id = positiveInt(ctx.params.id, 'Vínculo');
  if (!LinkRepository.remove(id)) {
    const e = new Error('El vínculo no existe.');
    e.statusCode = 404;
    throw e;
  }
  writeAudit({ userId: ctx.user.id, action: 'QUITAR_VINCULO', entityType: 'GUARDIAN_STUDENT', entityId: id, details: 'Vínculo retirado', ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 200, { ok: true });
}

function audit(ctx) { sendJson(ctx.res, 200, { audit: AuditRepository.list({ limit: 350 }) }); }

module.exports = { roles, permissions, createRole, updateRole, deleteRole, userRoles, guardians, linkStudents, users, createUser, updateUser, deleteUser, students, createStudent, updateStudent, links, createLink, removeLink, audit };
