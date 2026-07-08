const express = require('express');
const { getDb } = require('../config/database');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// GET /api/programs - public, returns active programs
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { all } = req.query;
    // If authenticated admin, can request all
    let programs;
    if (all === 'true') {
      programs = db.prepare(`
        SELECT p.*, COUNT(a.id) as attendance_count
        FROM programs p
        LEFT JOIN attendance a ON a.program_id = p.id
        GROUP BY p.id
        ORDER BY p.created_at DESC
      `).all();
    } else {
      programs = db.prepare(`
        SELECT p.*, COUNT(a.id) as attendance_count
        FROM programs p
        LEFT JOIN attendance a ON a.program_id = p.id
        WHERE p.active = 1
        GROUP BY p.id
        ORDER BY p.event_date ASC
      `).all();
    }
    res.json({ programs });
  } catch (err) {
    logger.error('Get programs error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/programs/:id - public
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const program = db.prepare(`
      SELECT p.*, COUNT(a.id) as attendance_count
      FROM programs p
      LEFT JOIN attendance a ON a.program_id = p.id
      WHERE p.id = ?
      GROUP BY p.id
    `).get(req.params.id);
    if (!program) return res.status(404).json({ error: 'Program not found' });
    res.json({ program });
  } catch (err) {
    logger.error('Get program error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/programs - admin only
router.post('/', authMiddleware, adminOnly, (req, res) => {
  try {
    const { name, description, event_date, location, active = 1 } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Program name is required' });

    const db = getDb();
    const result = db.prepare(`
      INSERT INTO programs (name, description, event_date, location, active)
      VALUES (?, ?, ?, ?, ?)
    `).run(name.trim(), description || null, event_date || null, location || null, active ? 1 : 0);

    const program = db.prepare('SELECT * FROM programs WHERE id = ?').get(result.lastInsertRowid);
    logger.info('Program created', { id: result.lastInsertRowid, name });
    res.status(201).json({ program });
  } catch (err) {
    logger.error('Create program error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/programs/:id - admin only
router.put('/:id', authMiddleware, adminOnly, (req, res) => {
  try {
    const { name, description, event_date, location, active } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Program name is required' });

    const db = getDb();
    const existing = db.prepare('SELECT id FROM programs WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Program not found' });

    db.prepare(`
      UPDATE programs SET name=?, description=?, event_date=?, location=?, active=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(name.trim(), description || null, event_date || null, location || null, active ? 1 : 0, req.params.id);

    const program = db.prepare('SELECT * FROM programs WHERE id = ?').get(req.params.id);
    logger.info('Program updated', { id: req.params.id });
    res.json({ program });
  } catch (err) {
    logger.error('Update program error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/programs/:id - admin only
router.delete('/:id', authMiddleware, adminOnly, (req, res) => {
  try {
    const db = getDb();
    const program = db.prepare('SELECT * FROM programs WHERE id = ?').get(req.params.id);
    if (!program) return res.status(404).json({ error: 'Program not found' });

    const attCount = db.prepare('SELECT COUNT(*) as c FROM attendance WHERE program_id = ?').get(req.params.id);
    if (attCount.c > 0) {
      return res.status(400).json({
        error: `Cannot delete program with ${attCount.c} attendance records. Deactivate it instead.`,
      });
    }

    db.prepare('DELETE FROM programs WHERE id = ?').run(req.params.id);
    logger.info('Program deleted', { id: req.params.id, name: program.name });
    res.json({ message: 'Program deleted successfully' });
  } catch (err) {
    logger.error('Delete program error', { error: err.message });
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
