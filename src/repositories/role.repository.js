const { openDatabase } = require('../config/database');

function list() {
  return openDatabase().prepare('SELECT id, code, name, description FROM roles ORDER BY id').all();
}

function findByCode(code) {
  return openDatabase().prepare('SELECT id, code, name, description FROM roles WHERE code=?').get(code);
}

module.exports = { list, findByCode };
