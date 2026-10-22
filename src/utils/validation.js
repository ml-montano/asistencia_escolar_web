function text(value, max = 120) {
  return String(value ?? '').trim().slice(0, max);
}

function required(value, label, max = 120) {
  const v = text(value, max);
  if (!v) throw badRequest(`${label} es obligatorio.`);
  return v;
}

function oneOf(value, allowed, label) {
  const v = String(value ?? '').trim().toUpperCase();
  if (!allowed.includes(v)) throw badRequest(`${label} no es válido.`);
  return v;
}

function email(value) {
  const v = text(value, 150).toLowerCase();
  if (!v) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw badRequest('El correo no es válido.');
  return v;
}

function password(value, requiredValue = false) {
  const v = String(value ?? '');
  if (!v && !requiredValue) return '';
  if (v.length < 6 || v.length > 128) throw badRequest('La contraseña debe tener entre 6 y 128 caracteres.');
  return v;
}

function positiveInt(value, label = 'Identificador') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw badRequest(`${label} no es válido.`);
  return n;
}

function badRequest(message) {
  const e = new Error(message);
  e.statusCode = 400;
  return e;
}

function conflict(message) {
  const e = new Error(message);
  e.statusCode = 409;
  return e;
}

function forbidden(message = 'No tienes permisos para realizar esta acción.') {
  const e = new Error(message);
  e.statusCode = 403;
  return e;
}

function notFound(message = 'Registro no encontrado.') {
  const e = new Error(message);
  e.statusCode = 404;
  return e;
}

module.exports = { text, required, oneOf, email, password, positiveInt, badRequest, conflict, forbidden, notFound };
