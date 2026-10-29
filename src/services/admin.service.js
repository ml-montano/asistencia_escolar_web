const RoleRepository = require('../repositories/role.repository');
const UserRepository = require('../repositories/user.repository');
const StudentRepository = require('../repositories/student.repository');
const LinkRepository = require('../repositories/link.repository');
const { hashPassword } = require('../utils/password');
const { required, text, email, password, oneOf, positiveInt, conflict, notFound, forbidden } = require('../utils/validation');

function normalizeUserPayload(body, { creating = false } = {}) {
  const roleCode = text(body.roleCode, 40).toUpperCase();
  const role = RoleRepository.findByCode(roleCode);
  if (!role) throw conflict('El rol seleccionado no existe.');
  return {
    roleId: role.id,
    roleCode,
    username: creating ? required(body.username, 'Usuario', 40).toLowerCase() : undefined,
    dni: text(body.dni, 15),
    firstName: required(body.firstName, 'Nombres', 80),
    lastName: required(body.lastName, 'Apellidos', 100),
    email: email(body.email),
    phone: text(body.phone, 30),
    status: oneOf(body.status || 'ACTIVO', ['ACTIVO', 'INACTIVO'], 'Estado'),
    password: password(body.password, creating)
  };
}

function createUser(body) {
  const data = normalizeUserPayload(body, { creating: true });
  const { salt, hash } = hashPassword(data.password);
  try {
    return UserRepository.create({ ...data, passwordSalt: salt, passwordHash: hash });
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw conflict('El usuario, DNI o correo ya está registrado.');
    throw e;
  }
}

function updateUser(id, body) {
  const current = UserRepository.findById(id);
  if (!current) throw notFound('El usuario no existe.');
  if (current.deleted_at) throw conflict('El usuario fue eliminado y ya no puede editarse.');
  const data = normalizeUserPayload(body);
  data.username = body.username === undefined ? current.username : required(body.username, 'Usuario', 40).toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(data.username)) throw conflict('El usuario debe tener 3 a 40 caracteres sin espacios.');
  if (current.is_primary_admin && (data.roleCode !== 'ADMIN' || data.status !== 'ACTIVO')) {
    throw forbidden('No se puede cambiar el rol ni desactivar al administrador principal.');
  }
  try {
    UserRepository.update(id, data);
    if (data.password) {
      const { salt, hash } = hashPassword(data.password);
      UserRepository.updatePassword(id, salt, hash);
    }
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw conflict('El nombre de usuario, DNI o correo ya está registrado en otra cuenta.');
    throw e;
  }
}

function deleteUser(id, actorId) {
  const current=UserRepository.findById(id);
  if (!current || current.deleted_at) throw notFound('El usuario no existe.');
  if (id===actorId || current.is_primary_admin) throw forbidden('No puedes eliminar tu propia cuenta ni al administrador principal.');
  if (!UserRepository.softDelete(id)) throw conflict('No se pudo dar de baja la cuenta.');
}

function deleteRole(id) {
  const current=RoleRepository.findById(id);
  if (!current) throw notFound('El rol no existe.');
  const result=RoleRepository.softDelete(id);
  if (result===-1) throw forbidden('El rol ADMIN principal es obligatorio y no se puede eliminar.');
  if (result===-2) throw conflict('Primero debes reasignar o dar de baja a los usuarios que utilizan este rol.');
  if (!result) throw conflict('No se pudo eliminar el rol.');
}

function saveRole(id, body) {
  const current=id ? RoleRepository.findById(id) : null;
  if (id && !current) throw notFound('El rol no existe.');
  const code=current?.code || required(body.code, 'Código del rol', 30).toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{2,29}$/.test(code)) throw conflict('El código debe tener 3 a 30 letras, números o guiones bajos.');
  if (!id && RoleRepository.codeExists(code)) throw conflict('Ese código de rol ya existe o fue reservado por un rol eliminado.');
  const permissionCodes=body.permissionCodes;
  if (!Array.isArray(permissionCodes) || !permissionCodes.every(x => typeof x === 'string')) {
    throw conflict('Selecciona los permisos del rol.');
  }
  const selected=new Set(permissionCodes);
  const requirements = {
    'admin.roles.manage':'admin.roles.view',
    'admin.users.manage':'admin.users.view',
    'admin.students.manage':'admin.students.view',
    'admin.links.manage':'admin.links.view',
    'attendance.register':'attendance.students.view',
    'attendance.students.academic.edit':'attendance.students.view',
    'parent.notifications.manage':'parent.notifications.view',
    'profile.edit':'profile.view'
  };
  for (const [permission, requiredPermission] of Object.entries(requirements)) {
    if (selected.has(permission)) selected.add(requiredPermission);
  }
  const unique=[...selected];
  const valid=new Set(RoleRepository.permissions().map(p => p.code));
  if (unique.some(x => !valid.has(x))) throw conflict('Se ha seleccionado un permiso desconocido.');
  if (code === 'ADMIN' && (!unique.includes('admin.roles.manage') || !unique.includes('admin.users.manage'))) {
    throw conflict('El rol ADMIN debe conservar la administración de roles y usuarios para evitar bloqueos.');
  }
  return RoleRepository.save({id,code,name:required(body.name,'Nombre del rol',80),
    description:required(body.description,'Descripción',250),permissionCodes:unique});
}

function normalizeStudent(body) {
  return {
    dni: required(body.dni, 'DNI', 15),
    firstName: required(body.firstName, 'Nombres', 80),
    lastName: required(body.lastName, 'Apellidos', 100),
    level: text(body.level, 40),
    grade: text(body.grade, 30),
    section: text(body.section, 20),
    status: oneOf(body.status || 'ACTIVO', ['ACTIVO', 'INACTIVO'], 'Estado')
  };
}

function createStudent(body) {
  try { return StudentRepository.create(normalizeStudent(body)); }
  catch (e) {
    if (String(e.message).includes('UNIQUE')) throw conflict('Ya existe un estudiante con ese DNI.');
    throw e;
  }
}

function updateStudent(id, body) {
  if (!StudentRepository.findById(id)) throw notFound('El estudiante no existe.');
  try { StudentRepository.update(id, normalizeStudent(body)); }
  catch (e) {
    if (String(e.message).includes('UNIQUE')) throw conflict('Ya existe otro estudiante con ese DNI.');
    throw e;
  }
}

function createLink(body) {
  const guardianUserId = positiveInt(body.guardianUserId, 'Padre / apoderado');
  const studentId = positiveInt(body.studentId, 'Estudiante');
  const guardian = UserRepository.findById(guardianUserId);
  if (!guardian || !RoleRepository.has(guardian.id, 'parent.children.view')) throw conflict('El usuario seleccionado debe tener permiso de consultar hijos.');
  const student = StudentRepository.findById(studentId);
  if (!student) throw notFound('El estudiante no existe.');
  try {
    return LinkRepository.create({ guardianUserId, studentId, relationship: text(body.relationship, 40) || 'Apoderado', isPrimary: body.isPrimary !== false });
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw conflict('Ese padre ya está vinculado al estudiante.');
    throw e;
  }
}

module.exports = { createUser, updateUser, deleteUser, saveRole, deleteRole, createStudent, updateStudent, createLink };
