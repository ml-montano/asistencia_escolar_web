const RoleRepository = require('../repositories/role.repository');
const UserRepository = require('../repositories/user.repository');
const StudentRepository = require('../repositories/student.repository');
const LinkRepository = require('../repositories/link.repository');
const { hashPassword } = require('../utils/password');
const { required, text, email, password, oneOf, positiveInt, conflict, notFound } = require('../utils/validation');

function normalizeUserPayload(body, { creating = false } = {}) {
  const roleCode = oneOf(body.roleCode, ['ADMIN', 'AUXILIAR', 'PADRE'], 'Rol');
  const role = RoleRepository.findByCode(roleCode);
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
  const data = normalizeUserPayload(body);
  try {
    UserRepository.update(id, data);
    if (data.password) {
      const { salt, hash } = hashPassword(data.password);
      UserRepository.updatePassword(id, salt, hash);
    }
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw conflict('El DNI o correo ya está registrado en otra cuenta.');
    throw e;
  }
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
  if (!guardian || guardian.role_code !== 'PADRE') throw conflict('El usuario seleccionado debe tener rol Padre / Apoderado.');
  const student = StudentRepository.findById(studentId);
  if (!student) throw notFound('El estudiante no existe.');
  try {
    return LinkRepository.create({ guardianUserId, studentId, relationship: text(body.relationship, 40) || 'Apoderado', isPrimary: body.isPrimary !== false });
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw conflict('Ese padre ya está vinculado al estudiante.');
    throw e;
  }
}

module.exports = { createUser, updateUser, createStudent, updateStudent, createLink };
