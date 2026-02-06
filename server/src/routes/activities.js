const express = require('express');
const db = require('../db/init');
const { parseActivities } = require('../services/openai');

const router = express.Router();

const MAX_INPUT_LENGTH = 5000;

const insertStmt = db.prepare(
  'INSERT INTO activities (activity, schedule, place, remark, raw_input, profile_id) VALUES (?, ?, ?, ?, ?, ?)'
);

const updateStmt = db.prepare(
  'UPDATE activities SET activity=?, schedule=?, place=?, remark=?, profile_id=? WHERE id=?'
);

// POST /api/activities/parse
router.post('/parse', async (req, res, next) => {
  try {
    const { text, profile_id } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }

    if (text.length > MAX_INPUT_LENGTH) {
      return res.status(400).json({ error: `Text must be under ${MAX_INPUT_LENGTH} characters` });
    }

    const activities = await parseActivities(text.trim());

    const profileId = profile_id ? Number(profile_id) : null;
    const allProfiles = db.prepare('SELECT id, name FROM profiles ORDER BY name').all();
    const inserted = [];

    for (const a of activities) {
      let targetProfiles = [];

      // Check if activity has a profile name extracted from text
      if (a.profile_name) {
        // Try to match against existing profiles (case-insensitive)
        const matchedProfile = allProfiles.find(
          p => p.name.toLowerCase() === a.profile_name.toLowerCase()
        );
        if (matchedProfile) {
          targetProfiles = [matchedProfile];
        }
      }

      // If no match found from text, use original logic
      if (targetProfiles.length === 0) {
        if (profileId) {
          // Use selected profile
          const profile = allProfiles.find(p => p.id === profileId);
          if (profile) targetProfiles = [profile];
        } else {
          // Add to all profiles
          targetProfiles = allProfiles;
        }
      }

      // Insert activity for each target profile
      for (const p of targetProfiles) {
        const result = insertStmt.run(a.activity, a.schedule, a.place, a.remark || '', text.trim(), p.id);
        inserted.push({
          id: result.lastInsertRowid,
          activity: a.activity,
          schedule: a.schedule,
          place: a.place,
          remark: a.remark || '',
          profile_id: p.id,
          profile_name: p.name,
        });
      }
    }

    res.status(201).json({ activities: inserted });
  } catch (err) {
    next(err);
  }
});

// GET /api/activities
router.get('/', (req, res) => {
  const { profile_id } = req.query;
  let rows;
  if (profile_id) {
    rows = db.prepare('SELECT id, activity, schedule, place, remark, created_at FROM activities WHERE profile_id = ? ORDER BY id DESC').all(Number(profile_id));
  } else {
    rows = db.prepare(
      `SELECT a.id, a.activity, a.schedule, a.place, a.remark, a.created_at, a.profile_id, p.name AS profile_name
       FROM activities a LEFT JOIN profiles p ON a.profile_id = p.id
       ORDER BY p.name, a.id DESC`
    ).all();
  }
  res.json({ activities: rows });
});

// PUT /api/activities/:id
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { activity, schedule, place, remark, profile_id } = req.body;

  if (!activity || typeof activity !== 'string' || activity.trim().length === 0) {
    return res.status(400).json({ error: 'Activity is required' });
  }
  if (!schedule || typeof schedule !== 'string' || schedule.trim().length === 0) {
    return res.status(400).json({ error: 'Schedule is required' });
  }
  if (!place || typeof place !== 'string' || place.trim().length === 0) {
    return res.status(400).json({ error: 'Place is required' });
  }

  const remarkVal = remark || '';
  const profileId = profile_id ? Number(profile_id) : null;

  const result = updateStmt.run(activity.trim(), schedule.trim(), place.trim(), remarkVal, profileId, id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  const updated = db.prepare(
    'SELECT a.*, p.name AS profile_name FROM activities a LEFT JOIN profiles p ON a.profile_id = p.id WHERE a.id = ?'
  ).get(id);

  res.json({ activity: updated });
});

// DELETE /api/activities/:id
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const result = db.prepare('DELETE FROM activities WHERE id = ?').run(id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Activity not found' });
  }

  res.json({ success: true });
});

module.exports = router;
