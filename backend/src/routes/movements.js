const express = require('express');
const router = express.Router();
const db = require('../db');
const authenticateToken = require('../middleware/auth');

// Protect all routes here
router.use(authenticateToken);

// GET /api/movements - Fetch movements (with optional filters)
router.get('/', async (req, res) => {
  try {
    // Return all movements sorted by date DESC and then ID DESC
    const movements = await db.query(
      'SELECT m.*, p.name AS provider_name FROM movements m JOIN providers p ON m.provider_id = p.id ORDER BY m.date DESC, m.id DESC'
    );
    res.json(movements);
  } catch (error) {
    console.error('Fetch movements error:', error);
    res.status(500).json({ error: 'Failed to retrieve movements.' });
  }
});

// POST /api/movements - Record a new movement
router.post('/', async (req, res) => {
  const { provider_id, type, date, batch, pallets, boxes, cbm, note } = req.body;

  if (!provider_id) {
    return res.status(400).json({ error: '3PL provider selection is required.' });
  }
  if (!type || !['in', 'out'].includes(type)) {
    return res.status(400).json({ error: 'Valid movement type (in or out) is required.' });
  }
  if (!date) {
    return res.status(400).json({ error: 'Date is required.' });
  }

  const pVal = Math.round(Number(pallets) || 0);
  const bVal = Math.round(Number(boxes) || 0);
  const cVal = Number(cbm) || 0;

  if (pVal === 0 && bVal === 0 && cVal === 0) {
    return res.status(400).json({ error: 'Enter at least a pallet count, box count or CBM.' });
  }

  try {
    const rows = await db.query(
      'INSERT INTO movements (provider_id, type, date, batch, pallets, boxes, cbm, note) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
      [provider_id, type, date, batch ? batch.trim() : null, pVal, bVal, cVal, note ? note.trim() : null]
    );

    res.status(201).json({
      id: rows[0].id,
      provider_id,
      type,
      date,
      batch,
      pallets: pVal,
      boxes: bVal,
      cbm: cVal,
      note
    });
  } catch (error) {
    console.error('Create movement error:', error);
    res.status(500).json({ error: 'Failed to record movement.' });
  }
});

// PUT /api/movements/:id - Update an existing movement
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { provider_id, type, date, batch, pallets, boxes, cbm, note } = req.body;

  if (!provider_id) {
    return res.status(400).json({ error: '3PL provider selection is required.' });
  }
  if (!type || !['in', 'out'].includes(type)) {
    return res.status(400).json({ error: 'Valid movement type (in or out) is required.' });
  }
  if (!date) {
    return res.status(400).json({ error: 'Date is required.' });
  }

  const pVal = Math.round(Number(pallets) || 0);
  const bVal = Math.round(Number(boxes) || 0);
  const cVal = Number(cbm) || 0;

  if (pVal === 0 && bVal === 0 && cVal === 0) {
    return res.status(400).json({ error: 'Enter at least a pallet count, box count or CBM.' });
  }

  try {
    const rows = await db.query(
      'UPDATE movements SET provider_id = $1, type = $2, date = $3, batch = $4, pallets = $5, boxes = $6, cbm = $7, note = $8 WHERE id = $9 RETURNING id',
      [provider_id, type, date, batch ? batch.trim() : null, pVal, bVal, cVal, note ? note.trim() : null, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Movement record not found.' });
    }

    res.json({
      id: parseInt(id),
      provider_id,
      type,
      date,
      batch,
      pallets: pVal,
      boxes: bVal,
      cbm: cVal,
      note
    });
  } catch (error) {
    console.error('Update movement error:', error);
    res.status(500).json({ error: 'Failed to update movement.' });
  }
});

// DELETE /api/movements/:id - Delete a movement
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const rows = await db.query('DELETE FROM movements WHERE id = $1 RETURNING id', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Movement record not found.' });
    }
    res.json({ message: 'Movement record deleted successfully.' });
  } catch (error) {
    console.error('Delete movement error:', error);
    res.status(500).json({ error: 'Failed to delete movement.' });
  }
});

module.exports = router;
