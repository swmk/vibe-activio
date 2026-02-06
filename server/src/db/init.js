const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', '..', 'activio.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    created_at  TEXT DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS activities (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    activity    TEXT NOT NULL,
    schedule    TEXT NOT NULL,
    place       TEXT NOT NULL,
    remark      TEXT DEFAULT '',
    raw_input   TEXT NOT NULL,
    created_at  TEXT DEFAULT (datetime('now'))
  )
`);

// Migrate: add profile_id column if it doesn't exist
const columns = db.prepare("PRAGMA table_info(activities)").all();
if (!columns.some((c) => c.name === 'profile_id')) {
  db.exec('ALTER TABLE activities ADD COLUMN profile_id INTEGER REFERENCES profiles(id)');
}

module.exports = db;
