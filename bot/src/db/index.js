const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

let db;

function getDbPath() {
  const raw = process.env.VALE_DB_PATH || './data/vale.db';
  return path.isAbsolute(raw) ? raw : path.join(process.cwd(), raw);
}

function openDb() {
  if (db) return db;
  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 3000;');
  migrate(db);
  return db;
}

function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
      total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
      messages INTEGER NOT NULL DEFAULT 0 CHECK (messages >= 0),
      voice_minutes INTEGER NOT NULL DEFAULT 0 CHECK (voice_minutes >= 0),
      last_message_xp_at INTEGER NOT NULL DEFAULT 0,
      daily_claimed_at INTEGER,
      banner_theme TEXT NOT NULL DEFAULT 'forest',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (guild_id, user_id)
    );
    CREATE INDEX IF NOT EXISTS idx_users_leaderboard ON users(guild_id, total_xp DESC, xp DESC, user_id ASC);
    CREATE TABLE IF NOT EXISTS xp_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      actor_id TEXT,
      delta INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_xp_log_guild_user ON xp_log(guild_id, user_id, created_at DESC);
  `);
}

function closeDb() {
  if (db) { db.close(); db = undefined; }
}

module.exports = { openDb, closeDb, getDbPath };
