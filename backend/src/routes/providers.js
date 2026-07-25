const express = require('express');
const router = express.Router();
const db = require('../db');
const authenticateToken = require('../middleware/auth');

// Protect all routes here
router.use(authenticateToken);

// GET /api/providers - List all active 3PL companies
router.get('/', async (req, res) => {
  try {
    const providers = await db.query('SELECT * FROM providers WHERE is_deleted = FALSE ORDER BY name ASC');
    res.json(providers);
  } catch (error) {
    console.error('Fetch providers error:', error);
    res.status(500).json({ error: 'Failed to retrieve 3PL companies.' });
  }
});

// POST /api/providers - Create a 3PL company
router.post('/', async (req, res) => {
  const { name, contract_pallets, contract_cbm } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({ error: 'Company name is required.' });
  }

  const pallets = Math.round(Number(contract_pallets) || 0);
  const cbm = Number(contract_cbm) || 0;

  try {
    const rows = await db.query(
      'INSERT INTO providers (name, contract_pallets, contract_cbm) VALUES ($1, $2, $3) RETURNING id',
      [name.trim(), pallets, cbm]
    );
    
    res.status(201).json({
      id: rows[0].id,
      name: name.trim(),
      contract_pallets: pallets,
      contract_cbm: cbm
    });
  } catch (error) {
    console.error('Create provider error:', error);
    res.status(500).json({ error: 'Failed to create 3PL company.' });
  }
});

// PUT /api/providers/:id - Update a 3PL company
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, contract_pallets, contract_cbm } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({ error: 'Company name is required.' });
  }

  const pallets = Math.round(Number(contract_pallets) || 0);
  const cbm = Number(contract_cbm) || 0;

  try {
    const rows = await db.query(
      'UPDATE providers SET name = $1, contract_pallets = $2, contract_cbm = $3 WHERE id = $4 RETURNING id',
      [name.trim(), pallets, cbm, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: '3PL company not found.' });
    }

    res.json({
      id: parseInt(id),
      name: name.trim(),
      contract_pallets: pallets,
      contract_cbm: cbm
    });
  } catch (error) {
    console.error('Update provider error:', error);
    res.status(500).json({ error: 'Failed to update 3PL company.' });
  }
});

// DELETE /api/providers/:id - Soft-delete a 3PL company
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const rows = await db.query('UPDATE providers SET is_deleted = TRUE WHERE id = $1 RETURNING id', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: '3PL company not found.' });
    }

    res.json({ message: '3PL company deactivated successfully.' });
  } catch (error) {
    console.error('Delete provider error:', error);
    res.status(500).json({ error: 'Failed to deactivate 3PL company.' });
  }
});

module.exports = router;
