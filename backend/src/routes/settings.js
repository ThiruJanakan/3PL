const express = require('express');
const router = express.Router();
const db = require('../db');
const authenticateToken = require('../middleware/auth');

// Protect all routes here
router.use(authenticateToken);

// GET /api/settings - Retrieve settings
router.get('/', async (req, res) => {
  try {
    const settings = await db.query('SELECT * FROM settings WHERE id = 1');
    if (settings.length === 0) {
      // Postgres insert on conflict do nothing
      await db.query('INSERT INTO settings (id, fy_start_month) VALUES (1, 4) ON CONFLICT (id) DO NOTHING');
      return res.json({ fy_start_month: 4 });
    }
    res.json(settings[0]);
  } catch (error) {
    console.error('Fetch settings error:', error);
    res.status(500).json({ error: 'Failed to retrieve settings.' });
  }
});

// PUT /api/settings - Update settings
router.put('/', async (req, res) => {
  const { fy_start_month } = req.body;
  const month = parseInt(fy_start_month);

  if (isNaN(month) || month < 1 || month > 12) {
    return res.status(400).json({ error: 'Financial year start month must be between 1 and 12.' });
  }

  try {
    await db.query('UPDATE settings SET fy_start_month = $1 WHERE id = 1', [month]);
    res.json({ message: 'Settings updated successfully.', fy_start_month: month });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

module.exports = router;
