const UserRepository = require('../repositories/user.repository');
const { readJson, sendJson, clientIp } = require('../utils/http');
const { email, text, password } = require('../utils/validation');
const { hashPassword, verifyPassword } = require('../utils/password');
const { writeAudit } = require('../utils/audit');

function get(ctx) {
  sendJson(ctx.res, 200, { user: UserRepository.findById(ctx.user.id) });
}

async function update(ctx) {
  const body = await readJson(ctx.req);
  UserRepository.updateProfile(ctx.user.id, { email: email(body.email), phone: text(body.phone, 30) });

  const newPassword = password(body.newPassword, false);
  if (newPassword) {
    const currentPassword = String(body.currentPassword || '');
    const stored = UserRepository.getPasswordData(ctx.user.id);
    if (!verifyPassword(currentPassword, stored.password_salt, stored.password_hash)) {
      const e = new Error('La contraseña actual no es correcta.');
      e.statusCode = 400;
      throw e;
    }
    const { salt, hash } = hashPassword(newPassword);
    UserRepository.updatePassword(ctx.user.id, salt, hash);
  }

  writeAudit({ userId: ctx.user.id, action: 'ACTUALIZAR_PERFIL', entityType: 'USER', entityId: ctx.user.id, details: newPassword ? 'Contacto y contraseña actualizados' : 'Datos de contacto actualizados', ipAddress: clientIp(ctx.req) });
  sendJson(ctx.res, 200, { ok: true, user: UserRepository.findById(ctx.user.id) });
}

module.exports = { get, update };
