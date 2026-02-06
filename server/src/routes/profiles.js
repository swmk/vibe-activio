const express = require('express');
const db = require('../db/init');

const router = express.Router();

// GET /api/profiles
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, name, created_at FROM profiles ORDER BY name').all();
  res.json({ profiles: rows });
});

// POST /api/profiles
router.post('/', (req, res) => {
  const { name } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Name is required' });
  }

  if (name.trim().length > 100) {
    return res.status(400).json({ error: 'Name must be under 100 characters' });
  }

  const result = db.prepare('INSERT INTO profiles (name) VALUES (?)').run(name.trim());
  res.status(201).json({ profile: { id: result.lastInsertRowid, name: name.trim() } });
});

// DELETE /api/profiles/:id
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  const deleteAll = db.transaction(() => {
    db.prepare('DELETE FROM activities WHERE profile_id = ?').run(id);
    const result = db.prepare('DELETE FROM profiles WHERE id = ?').run(id);
    return result;
  });

  const result = deleteAll();

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json({ success: true });
});

module.exports = router;
