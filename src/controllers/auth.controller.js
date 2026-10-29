const AuthService = require('../services/auth.service');
const { createSession, destroySession, getSession, cookieHeader, clearCookieHeader } = require('../middleware/session');
const { readJson, sendJson, clientIp } = require('../utils/http');
const { text } = require('../utils/validation');
const { writeAudit } = require('../utils/audit');
const UserRepository = require('../repositories/user.repository');
const RoleRepository = require('../repositories/role.repository');

const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function checkRate(ip) {
  const now = Date.now();
  const item = attempts.get(ip) || { count: 0, resetAt: now + WINDOW_MS };
  if (item.resetAt <= now) { item.count = 0; item.resetAt = now + WINDOW_MS; }
  item.count += 1;
  attempts.set(ip, item);
  return item.count <= MAX_ATTEMPTS;
}

async function login(ctx) {
  const ip = clientIp(ctx.req);
  if (!checkRate(ip)) {
    const e = new Error('Demasiados intentos. Espera unos minutos antes de volver a intentar.');
    e.statusCode = 429;
    throw e;
  }
  const body = await readJson(ctx.req);
  const username = text(body.username, 40).toLowerCase();
  const password = String(body.password || '');
  const user = AuthService.authenticate(username, password);
  if (!user) {
    writeAudit({ action: 'LOGIN_FALLIDO', entityType: 'AUTH', details: `Usuario: ${username}`, ipAddress: ip });
    const e = new Error('Usuario o contraseña incorrectos.');
    e.statusCode = 401;
    throw e;
  }
  attempts.delete(ip);
  const session = createSession(user.id);
  ctx.res.setHeader('Set-Cookie', cookieHeader(session.sid));
  writeAudit({ userId: user.id, action: 'LOGIN', entityType: 'AUTH', entityId: user.id, details: 'Inicio de sesión correcto', ipAddress: ip });
  sendJson(ctx.res, 200, { ok: true, role: user.role_code });
}

function sessionInfo(ctx) {
  const session = getSession(ctx.req);
  if (!session) {
    const e = new Error('No hay una sesión activa.');
    e.statusCode = 401;
    throw e;
  }
  const user = UserRepository.findById(session.userId);
  if (!user || user.status !== 'ACTIVO') {
    const e = new Error('La cuenta no tiene acceso.');
    e.statusCode = 401;
    throw e;
  }
  sendJson(ctx.res, 200, { user, permissions: RoleRepository.forUser(user.id), csrfToken: session.csrf });
}

function logout(ctx) {
  const session = getSession(ctx.req);
  if (session) writeAudit({ userId: session.userId, action: 'LOGOUT', entityType: 'AUTH', entityId: session.userId, details: 'Cierre de sesión', ipAddress: clientIp(ctx.req) });
  destroySession(ctx.req);
  ctx.res.setHeader('Set-Cookie', clearCookieHeader());
  sendJson(ctx.res, 200, { ok: true });
}

module.exports = { login, sessionInfo, logout };
