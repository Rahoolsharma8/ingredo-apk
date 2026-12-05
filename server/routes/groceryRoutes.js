import express from 'express';
import { readDb, writeDb } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get grocery list
router.get('/', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const list = db.groceries[userId] || [];
  return res.json({ groceries: list });
});

// Add single grocery item
router.post('/', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const { name, category, amount } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Item name is required.' });
  }

  if (!db.groceries[userId]) {
    db.groceries[userId] = [];
  }

  const newItem = {
    id: 'g_' + Date.now(),
    name: name.trim(),
    category: category || 'Pantry & Staples',
    amount: amount || '1',
    checked: false,
    addedAt: new Date().toISOString()
  };

  db.groceries[userId].unshift(newItem);
  writeDb(db);
  return res.status(201).json({ message: 'Grocery item added', item: newItem, groceries: db.groceries[userId] });
});

// Batch add items (from missing recipe ingredients)
router.post('/batch', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Items array is required.' });
  }

  if (!db.groceries[userId]) {
    db.groceries[userId] = [];
  }

  items.forEach(raw => {
    if (!raw.name) return;
    const existing = db.groceries[userId].find(
      g => g.name.toLowerCase() === raw.name.toLowerCase().trim()
    );
    if (!existing) {
      db.groceries[userId].unshift({
        id: 'g_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        name: raw.name.trim(),
        category: raw.category || 'Pantry & Staples',
        amount: raw.amount ? `${raw.amount} ${raw.unit || ''}`.trim() : '1',
        checked: false,
        addedAt: new Date().toISOString()
      });
    }
  });

  writeDb(db);
  return res.json({ message: 'Items added to grocery list', groceries: db.groceries[userId] });
});

// Toggle checked status
router.put('/:id/toggle', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const itemId = req.params.id;

  const list = db.groceries[userId] || [];
  const item = list.find(g => g.id === itemId);
  if (!item) {
    return res.status(404).json({ error: 'Grocery item not found.' });
  }

  item.checked = !item.checked;
  writeDb(db);
  return res.json({ message: 'Toggled', item, groceries: db.groceries[userId] });
});

// Delete single item
router.delete('/:id', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const itemId = req.params.id;

  const list = db.groceries[userId] || [];
  db.groceries[userId] = list.filter(g => g.id !== itemId);
  writeDb(db);
  return res.json({ message: 'Item deleted', groceries: db.groceries[userId] });
});

// Clear checked items
router.delete('/actions/clear-checked', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const list = db.groceries[userId] || [];
  db.groceries[userId] = list.filter(g => !g.checked);
  writeDb(db);
  return res.json({ message: 'Cleared completed items', groceries: db.groceries[userId] });
});

export default router;
