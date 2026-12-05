import express from 'express';
import { readDb, writeDb } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

function getUserId(req) {
  return req.user?.id || req.user?._id || req.user?.userId;
}

// Get user's pantry
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = readDb();
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized user.' });

    if (!db.pantries) db.pantries = {};
    const items = db.pantries[userId] || [];
    return res.json({ pantry: items });
  } catch (err) {
    console.error('Error fetching pantry:', err);
    return res.status(500).json({ error: 'Failed to load pantry.' });
  }
});

// Add an item to pantry
router.post('/', authenticateToken, (req, res) => {
  try {
    const { name, category, quantity, unit, expiryDate } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Ingredient name is required.' });
    }

    const db = readDb();
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized user.' });

    if (!db.pantries) db.pantries = {};
    if (!Array.isArray(db.pantries[userId])) {
      db.pantries[userId] = [];
    }

    const cleanName = String(name).trim();
    const existingIndex = db.pantries[userId].findIndex(
      item => item.name.toLowerCase() === cleanName.toLowerCase()
    );

    let createdOrUpdated;
    if (existingIndex >= 0) {
      const existing = db.pantries[userId][existingIndex];
      existing.quantity = Number(existing.quantity || 1) + Number(quantity || 1);
      if (expiryDate) existing.expiryDate = expiryDate;
      createdOrUpdated = existing;
    } else {
      const newItem = {
        id: 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name: cleanName,
        category: category || 'Vegetables',
        quantity: Number(quantity) || 1,
        unit: unit || 'pcs',
        expiryDate: expiryDate || null,
        addedAt: new Date().toISOString()
      };
      db.pantries[userId].unshift(newItem);
      createdOrUpdated = newItem;
    }

    writeDb(db);
    return res.status(201).json({
      message: 'Item saved to pantry',
      item: createdOrUpdated,
      pantry: db.pantries[userId]
    });
  } catch (err) {
    console.error('Error adding pantry item:', err);
    return res.status(500).json({ error: 'Failed to add item to pantry.' });
  }
});

// Batch add ingredients
router.post('/batch', authenticateToken, (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array is required.' });
    }

    const db = readDb();
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized user.' });

    if (!db.pantries) db.pantries = {};
    if (!Array.isArray(db.pantries[userId])) {
      db.pantries[userId] = [];
    }

    for (const raw of items) {
      if (!raw?.name) continue;
      const cleanName = String(raw.name).trim();
      const idx = db.pantries[userId].findIndex(
        i => i.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (idx >= 0) {
        db.pantries[userId][idx].quantity = Number(db.pantries[userId][idx].quantity || 1) + Number(raw.quantity || 1);
      } else {
        db.pantries[userId].unshift({
          id: 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          name: cleanName,
          category: raw.category || 'Vegetables',
          quantity: Number(raw.quantity) || 1,
          unit: raw.unit || 'pcs',
          expiryDate: raw.expiryDate || null,
          addedAt: new Date().toISOString()
        });
      }
    }

    writeDb(db);
    return res.json({ message: 'Batch items added', pantry: db.pantries[userId] });
  } catch (err) {
    console.error('Error batch adding pantry items:', err);
    return res.status(500).json({ error: 'Failed to batch add items.' });
  }
});

// Update an item
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const db = readDb();
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized user.' });

    if (!db.pantries) db.pantries = {};
    const list = db.pantries[userId] || [];
    const item = list.find(i => String(i.id) === String(req.params.id));
    if (!item) {
      return res.status(404).json({ error: 'Pantry item not found.' });
    }

    const { name, category, quantity, unit, expiryDate } = req.body;
    if (name !== undefined) item.name = String(name).trim();
    if (category !== undefined) item.category = category;
    if (quantity !== undefined) item.quantity = Number(quantity);
    if (unit !== undefined) item.unit = unit;
    if (expiryDate !== undefined) item.expiryDate = expiryDate;

    writeDb(db);
    return res.json({ message: 'Item updated', item, pantry: db.pantries[userId] });
  } catch (err) {
    console.error('Error updating pantry item:', err);
    return res.status(500).json({ error: 'Failed to update pantry item.' });
  }
});

// Delete an item
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const db = readDb();
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: 'Unauthorized user.' });

    if (!db.pantries) db.pantries = {};
    const list = db.pantries[userId] || [];
    const initialLen = list.length;
    db.pantries[userId] = list.filter(i => String(i.id) !== String(req.params.id));

    if (db.pantries[userId].length === initialLen) {
      return res.status(404).json({ error: 'Pantry item not found.' });
    }

    writeDb(db);
    return res.json({ message: 'Item deleted', pantry: db.pantries[userId] });
  } catch (err) {
    console.error('Error deleting pantry item:', err);
    return res.status(500).json({ error: 'Failed to delete pantry item.' });
  }
});

export default router;