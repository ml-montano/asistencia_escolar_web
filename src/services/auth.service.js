const UserRepository = require('../repositories/user.repository');
const { verifyPassword } = require('../utils/password');

function authenticate(username, password) {
  const user = UserRepository.findByUsername(username);
  if (!user || user.status !== 'ACTIVO' || !verifyPassword(password, user.password_salt, user.password_hash)) return null;
  const { password_salt, password_hash, ...safe } = user;
  return safe;
}

module.exports = { authenticate };
