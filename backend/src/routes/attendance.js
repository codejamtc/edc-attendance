const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../config/database');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Multer for face images
const facesDir = process.env.FACES_PATH
  ? path.resolve(__dirname, '../../', process.env.FACES_PATH)
  : path.join(__dirname, '../../data/faces');

if (!fs.existsSync(facesDir)) fs.mkdirSync(facesDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, facesDir),
  filename: (req, file, cb) => cb(null, `${uuidv4()}.jpg`),
});
const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FACE_SIZE) || 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only images allowed'));
    cb(null, true);
  },
});

// POST /api/attendance - public (submit from kiosk or QR form)
router.post('/', upload.single('face_image'), async (req, res) => {
  try {
    const { program_id, first_name, last_name, mobile, face_descriptor, submitted_via } = req.body;

    if (!program_id || !first_name?.trim() || !last_name?.trim() || !mobile?.trim()) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'program_id, first_name, last_name, and mobile are required' });
    }

    const db = getDb();
    const program = db.prepare('SELECT id, name, active FROM programs WHERE id = ?').get(program_id);
    if (!program) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Program not found' });
    }
    if (!program.active) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Program is not currently active' });
    }

    const faceImagePath = req.file ? path.relative(facesDir, req.file.path) : null;

    const result = db.prepare(`
      INSERT INTO attendance (program_id, first_name, last_name, mobile, face_descriptor, face_image_path, submitted_via, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      program_id,
      first_name.trim(),
      last_name.trim(),
      mobile.trim(),
      face_descriptor || null,
      faceImagePath,
      submitted_via || 'manual',
      req.ip
    );

    // Save face profile separately if descriptor provided
    if (face_descriptor && faceImagePath) {
      db.prepare(`
        INSERT INTO face_profiles (attendance_id, descriptor, image_path)
        VALUES (?, ?, ?)
      `).run(result.lastInsertRowid, face_descriptor, faceImagePath);
    }

    const record = db.prepare(`
      SELECT a.*, p.name as program_name
      FROM attendance a JOIN programs p ON a.program_id = p.id
      WHERE a.id = ?
    `).get(result.lastInsertRowid);

    logger.info('Attendance submitted', {
      id: result.lastInsertRowid,
      program: program.name,
      name: `${first_name} ${last_name}`,
      via: submitted_via,
    });

    res.status(201).json({ record });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    logger.error('Submit attendance error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/attendance/face-match - public (check face against database)
router.post('/face-match', (req, res) => {
  try {
    const { descriptor, threshold = 0.45 } = req.body;
    if (!descriptor || !Array.isArray(descriptor)) {
      return res.status(400).json({ error: 'Face descriptor array required' });
    }

    const db = getDb();
    const profiles = db.prepare(`
      SELECT fp.*, a.first_name, a.last_name, a.mobile, a.program_id,
             p.name as program_name
      FROM face_profiles fp
      JOIN attendance a ON fp.attendance_id = a.id
      JOIN programs p ON a.program_id = p.id
    `).all();

    let best = null;
    let bestDist = Infinity;

    for (const profile of profiles) {
      try {
        const stored = JSON.parse(profile.descriptor);
        const dist = euclideanDistance(descriptor, stored);
        if (dist < bestDist) {
          bestDist = dist;
          best = profile;
        }
      } catch (e) {
        // skip malformed descriptor
      }
    }

    const matched = bestDist <= threshold;

    if (matched && best) {
      res.json({
        matched: true,
        confidence: Math.round((1 - bestDist) * 100),
        record: {
          id: best.attendance_id,
          first_name: best.first_name,
          last_name: best.last_name,
          mobile: best.mobile,
          program_id: best.program_id,
          program_name: best.program_name,
        },
      });
    } else {
      res.json({ matched: false });
    }
  } catch (err) {
    logger.error('Face match error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

function euclideanDistance(a, b) {
  if (a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum);
}

// GET /api/attendance - admin only
router.get('/', authMiddleware, adminOnly, (req, res) => {
  try {
    const db = getDb();
    const { program_id, search, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT a.*, p.name as program_name
      FROM attendance a
      JOIN programs p ON a.program_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (program_id) { query += ' AND a.program_id = ?'; params.push(program_id); }
    if (search) {
      query += ` AND (a.first_name LIKE ? OR a.last_name LIKE ? OR a.mobile LIKE ?)`;
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    const total = db.prepare(query.replace('SELECT a.*, p.name as program_name', 'SELECT COUNT(*) as c')).get(...params);
    query += ' ORDER BY a.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const records = db.prepare(query).all(...params);
    res.json({
      records,
      pagination: {
        total: total.c,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total.c / parseInt(limit)),
      },
    });
  } catch (err) {
    logger.error('Get attendance error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/attendance/stats - admin only
router.get('/stats', authMiddleware, adminOnly, (req, res) => {
  try {
    const db = getDb();
    const total = db.prepare('SELECT COUNT(*) as c FROM attendance').get();
    const withFace = db.prepare('SELECT COUNT(*) as c FROM attendance WHERE face_image_path IS NOT NULL').get();
    const byProgram = db.prepare(`
      SELECT p.name, p.id, COUNT(a.id) as count
      FROM programs p LEFT JOIN attendance a ON a.program_id = p.id
      GROUP BY p.id ORDER BY count DESC
    `).all();
    const today = db.prepare(`
      SELECT COUNT(*) as c FROM attendance WHERE DATE(created_at) = DATE('now')
    `).get();
    const thisWeek = db.prepare(`
      SELECT COUNT(*) as c FROM attendance WHERE created_at >= DATE('now', '-7 days')
    `).get();
    const recentActivity = db.prepare(`
      SELECT a.*, p.name as program_name FROM attendance a
      JOIN programs p ON a.program_id = p.id
      ORDER BY a.created_at DESC LIMIT 10
    `).all();

    res.json({
      total: total.c,
      withFace: withFace.c,
      today: today.c,
      thisWeek: thisWeek.c,
      byProgram,
      recentActivity,
    });
  } catch (err) {
    logger.error('Stats error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/attendance/:id - admin only
router.get('/:id', authMiddleware, adminOnly, (req, res) => {
  try {
    const db = getDb();
    const record = db.prepare(`
      SELECT a.*, p.name as program_name FROM attendance a
      JOIN programs p ON a.program_id = p.id WHERE a.id = ?
    `).get(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json({ record });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/attendance/:id - admin only
router.put('/:id', authMiddleware, adminOnly, (req, res) => {
  try {
    const { first_name, last_name, mobile, program_id } = req.body;
    if (!first_name?.trim() || !last_name?.trim() || !mobile?.trim()) {
      return res.status(400).json({ error: 'first_name, last_name, and mobile are required' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM attendance WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Record not found' });

    db.prepare(`
      UPDATE attendance SET first_name=?, last_name=?, mobile=?, program_id=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(first_name.trim(), last_name.trim(), mobile.trim(), program_id, req.params.id);

    const record = db.prepare(`
      SELECT a.*, p.name as program_name FROM attendance a
      JOIN programs p ON a.program_id = p.id WHERE a.id = ?
    `).get(req.params.id);

    logger.info('Attendance updated', { id: req.params.id });
    res.json({ record });
  } catch (err) {
    logger.error('Update attendance error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/attendance/:id - admin only
router.delete('/:id', authMiddleware, adminOnly, (req, res) => {
  try {
    const db = getDb();
    const record = db.prepare('SELECT * FROM attendance WHERE id = ?').get(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found' });

    // Delete face image if exists
    if (record.face_image_path) {
      const imgPath = path.join(facesDir, record.face_image_path);
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
    }

    db.prepare('DELETE FROM attendance WHERE id = ?').run(req.params.id);
    logger.info('Attendance deleted', { id: req.params.id });
    res.json({ message: 'Record deleted' });
  } catch (err) {
    logger.error('Delete attendance error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
