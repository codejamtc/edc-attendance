#!/usr/bin/env node
/**
 * Seed script — run manually: node src/utils/seed.js
 * Resets the DB and inserts fresh sample data.
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { getDb } = require('../config/database');
const bcrypt = require('bcryptjs');

const db = getDb();

console.log('🌱 Seeding database...\n');

// Clear existing data
db.exec('DELETE FROM face_profiles; DELETE FROM attendance; DELETE FROM programs; DELETE FROM users;');

// Admin user
const hash = bcrypt.hashSync('edc@2024', 12);
db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('admin', hash, 'admin');
console.log('✓ Admin user created  (admin / edc@2024)');

// Programs
const insertProg = db.prepare(
  'INSERT INTO programs (name, description, event_date, location, active) VALUES (?, ?, ?, ?, ?)'
);
const programs = [
  ['Entrepreneurship Bootcamp 2024', 'Intensive 3-day bootcamp for aspiring entrepreneurs', '2024-06-15', 'EDC Main Hall', 1],
  ['Digital Marketing Workshop', 'Hands-on digital marketing & social media strategies', '2024-06-20', 'Room 101', 1],
  ['Leadership Development Program', 'Leadership skills for young professionals', '2024-06-25', 'Conference Room A', 1],
  ['Business Plan Competition', 'Annual business plan pitch event', '2024-07-01', 'Auditorium', 1],
];
programs.forEach(p => insertProg.run(...p));
console.log('✓ 4 programs seeded');

// Attendance records
const progIds = db.prepare('SELECT id FROM programs').all().map(r => r.id);
const insertAtt = db.prepare(
  'INSERT INTO attendance (program_id, first_name, last_name, mobile, submitted_via, created_at) VALUES (?, ?, ?, ?, ?, ?)'
);
const sampleAttendees = [
  ['Amara', 'Silva', '0771234567'],
  ['Kavin', 'Perera', '0712345678'],
  ['Nisha', 'Fernando', '0761234567'],
  ['Dinesh', 'Rajapaksa', '0771112233'],
  ['Shalini', 'Wickramasinghe', '0712223344'],
  ['Roshan', 'Mendis', '0763334455'],
  ['Priya', 'Gunasekara', '0774445566'],
  ['Tharindu', 'Bandara', '0715556677'],
];
let attCount = 0;
sampleAttendees.forEach((a, i) => {
  const progId = progIds[i % progIds.length];
  const daysAgo = Math.floor(Math.random() * 14);
  const d = new Date(); d.setDate(d.getDate() - daysAgo);
  insertAtt.run(progId, a[0], a[1], a[2], i % 2 === 0 ? 'kiosk' : 'qr', d.toISOString());
  attCount++;
});
console.log(`✓ ${attCount} attendance records seeded`);
console.log('\n🎉 Seed complete!\n');
process.exit(0);
