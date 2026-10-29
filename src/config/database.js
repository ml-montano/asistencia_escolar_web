const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '../..');
const DB_PATH = path.join(ROOT, 'database', 'asistencia.db');
const SCHEMA_PATH = path.join(ROOT, 'database', 'schema.sql');
const SEED_PATH = path.join(ROOT, 'database', 'seed.sql');

let db;

function openDatabase() {
  if (!db) {
    db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA busy_timeout = 5000;');
  }
  return db;
}

function initializeDatabase({ reset = false } = {}) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  if (reset && fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
  const database = openDatabase();
  const hasRoles = database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='roles'").get();
  if (!hasRoles) {
    database.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
    database.exec(fs.readFileSync(SEED_PATH, 'utf8'));
  }
  database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  if (!database.prepare('SELECT 1 FROM schema_migrations WHERE version=3').get()) {
    database.exec(fs.readFileSync(path.join(ROOT,'database','migrate-v3.sql'), 'utf8'));
  }
  if (!database.prepare('SELECT 1 FROM schema_migrations WHERE version=4').get()) {
    database.exec(fs.readFileSync(path.join(ROOT,'database','migrate-v4.sql'), 'utf8'));
  }
  if (!database.prepare("SELECT 1 FROM users WHERE is_primary_admin=1 AND status='ACTIVO' AND deleted_at IS NULL").get()) {
    throw new Error('No existe una cuenta ADMIN principal activa. Se requiere recuperación administrativa segura.');
  }
  if (database.prepare('PRAGMA foreign_key_check').all().length) {
    throw new Error('La migración detectó referencias inválidas.');
  }
  return database;
}

function transaction(work) {
  const database = openDatabase();
  database.exec('BEGIN IMMEDIATE;');
  try {
    const result = work(database);
    database.exec('COMMIT;');
    return result;
  } catch (error) {
    try { database.exec('ROLLBACK;'); } catch {}
    throw error;
  }
}

module.exports = { ROOT, DB_PATH, openDatabase, initializeDatabase, transaction };
