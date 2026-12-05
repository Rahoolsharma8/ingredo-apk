import express from 'express';
import { readDb, writeDb } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const DEFAULT_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Get meal plan
router.get('/', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;

  if (!db.mealPlans[userId]) {
    const emptyPlan = {};
    DEFAULT_DAYS.forEach(day => {
      emptyPlan[day] = { breakfast: '', lunch: '', dinner: '' };
    });
    db.mealPlans[userId] = emptyPlan;
    writeDb(db);
  }

  return res.json({ mealPlan: db.mealPlans[userId] });
});

// Update full meal plan
router.post('/', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const { mealPlan } = req.body;

  if (!mealPlan) {
    return res.status(400).json({ error: 'Meal plan data required.' });
  }

  db.mealPlans[userId] = mealPlan;
  writeDb(db);
  return res.json({ message: 'Meal plan updated successfully', mealPlan: db.mealPlans[userId] });
});

// Assign recipe to slot
router.post('/assign', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const { day, slot, recipeTitle } = req.body;

  if (!day || !slot) {
    return res.status(400).json({ error: 'Day and slot are required.' });
  }

  if (!db.mealPlans[userId]) {
    db.mealPlans[userId] = {};
  }
  if (!db.mealPlans[userId][day]) {
    db.mealPlans[userId][day] = { breakfast: '', lunch: '', dinner: '' };
  }

  db.mealPlans[userId][day][slot] = recipeTitle || '';
  writeDb(db);
  return res.json({ message: 'Slot updated', mealPlan: db.mealPlans[userId] });
});

export default router;
