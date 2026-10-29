const crypto = require('crypto');
const UserRepository = require('../repositories/user.repository');
const RoleRepository = require('../repositories/role.repository');
const { parseCookies } = require('../utils/http');
const { forbidden } = require('../utils/validation');

const sessions = new Map();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function newToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function createSession(userId) {
  const sid = newToken();
  const csrf = newToken(24);
  sessions.set(sid, { userId, csrf, expiresAt: Date.now() + SESSION_TTL_MS });
  return { sid, csrf };
}

function getSession(req) {
  const sid = parseCookies(req).sid;
  if (!sid) return null;
  const session = sessions.get(sid);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(sid);
    return null;
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  return { sid, ...session };
}

function destroySession(req) {
  const session = getSession(req);
  if (session) sessions.delete(session.sid);
}

function requireUser(req, allowedRoles = [], permissionCode = null) {
  const session = getSession(req);
  if (!session) {
    const e = new Error('La sesión no es válida. Inicia sesión nuevamente.');
    e.statusCode = 401;
    throw e;
  }
  const user = UserRepository.findById(session.userId);
  if (!user || user.status !== 'ACTIVO') {
    sessions.delete(session.sid);
    const e = new Error('Tu cuenta no tiene acceso al sistema.');
    e.statusCode = 401;
    throw e;
  }
  if (allowedRoles.length && !allowedRoles.includes(user.role_code)) throw forbidden();
  if (permissionCode && !RoleRepository.has(user.id, permissionCode)) throw forbidden();
  return { user, session };
}

function verifyCsrf(req) {
  const session = getSession(req);
  if (!session) {
    const e = new Error('La sesión no es válida.');
    e.statusCode = 401;
    throw e;
  }
  const supplied = String(req.headers['x-csrf-token'] || '');
  if (!supplied || supplied !== session.csrf) {
    const e = new Error('Token de seguridad inválido. Recarga la página.');
    e.statusCode = 403;
    throw e;
  }
}

function cookieHeader(sid) {
  return `sid=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}`;
}

function clearCookieHeader() {
  return 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0';
}

module.exports = { createSession, getSession, destroySession, requireUser, verifyCsrf, cookieHeader, clearCookieHeader };
