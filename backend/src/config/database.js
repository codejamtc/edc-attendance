const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const DB_PATH = process.env.DB_PATH
  ? path.resolve(__dirname, '../../', process.env.DB_PATH)
  : path.join(__dirname, '../../data/attendance.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME
    );

    CREATE TABLE IF NOT EXISTS programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      event_date TEXT,
      location TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      mobile TEXT NOT NULL,
      face_descriptor TEXT,
      face_image_path TEXT,
      submitted_via TEXT DEFAULT 'manual',
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS face_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attendance_id INTEGER NOT NULL,
      descriptor TEXT NOT NULL,
      image_path TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (attendance_id) REFERENCES attendance(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_attendance_program ON attendance(program_id);
    CREATE INDEX IF NOT EXISTS idx_attendance_mobile ON attendance(mobile);
    CREATE INDEX IF NOT EXISTS idx_face_attendance ON face_profiles(attendance_id);
  `);

  // Seed default admin if not exists
  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get(
    process.env.ADMIN_USERNAME || 'admin'
  );
  if (!adminExists) {
    const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'edc@2024', 12);
    db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(
      process.env.ADMIN_USERNAME || 'admin',
      hash,
      'admin'
    );
    console.log('✓ Default admin user created');
  }

  // Seed sample programs if empty
  const progCount = db.prepare('SELECT COUNT(*) as c FROM programs').get();
  if (progCount.c === 0) {
    const insert = db.prepare(
      'INSERT INTO programs (name, description, event_date, location, active) VALUES (?, ?, ?, ?, ?)'
    );
    [
      ['Entrepreneurship Bootcamp', 'Intensive bootcamp for aspiring entrepreneurs', '2024-06-15', 'EDC Main Hall', 1],
      ['Digital Marketing Workshop', 'Hands-on digital marketing strategies', '2024-06-20', 'Room 101', 1],
      ['Leadership Development', 'Leadership skills for young professionals', '2024-06-25', 'Conference Room A', 1],
    ].forEach(p => insert.run(...p));
    console.log('✓ Sample programs seeded');
  }
}

module.exports = { getDb };
