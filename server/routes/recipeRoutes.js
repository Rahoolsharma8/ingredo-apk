import express from 'express';
import { readDb, writeDb } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Helper: Normalize ingredient name for matching (e.g., "Chicken Breast" -> "chicken")
function normalize(str) {
  return str.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
}

function isIngredientMatch(userIngName, recipeIngName) {
  const u = normalize(userIngName);
  const r = normalize(recipeIngName);

  if (u === r) return true;
  if (u.includes(r) || r.includes(u)) return true;

  // Word token matching
  const uWords = u.split(' ').filter(w => w.length > 2);
  const rWords = r.split(' ').filter(w => w.length > 2);
  return uWords.some(w => rWords.includes(w));
}

// Get all recipes
router.get('/', (req, res) => {
  const db = readDb();
  let recipes = db.recipes || [];

  const { search, cuisine, category, tag } = req.query;

  if (search) {
    const q = search.toLowerCase();
    recipes = recipes.filter(r =>
      r.title.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.ingredients.some(i => i.name.toLowerCase().includes(q))
    );
  }

  if (cuisine && cuisine !== 'All') {
    recipes = recipes.filter(r => r.cuisine.toLowerCase().includes(cuisine.toLowerCase()));
  }

  if (category && category !== 'All') {
    recipes = recipes.filter(r => r.category.toLowerCase().includes(category.toLowerCase()));
  }

  if (tag && tag !== 'All') {
    recipes = recipes.filter(r => r.tags && r.tags.includes(tag));
  }

  return res.json({ recipes });
});

// Match recipes against pantry ingredients
router.post('/match', (req, res) => {
  try {
    const db = readDb();
    const { ingredients = [] } = req.body;
    const userIngredients = ingredients.map(i => (typeof i === 'string' ? i : i.name));

    const recipes = db.recipes || [];

    const scoredRecipes = recipes.map(recipe => {
      const matched = [];
      const missing = [];

      recipe.ingredients.forEach(recipeIng => {
        const found = userIngredients.some(uIng => isIngredientMatch(uIng, recipeIng.name));
        if (found) {
          matched.push(recipeIng);
        } else {
          missing.push(recipeIng);
        }
      });

      const matchPercentage = Math.round((matched.length / recipe.ingredients.length) * 100);

      return {
        ...recipe,
        matchPercentage,
        matchedCount: matched.length,
        totalIngredients: recipe.ingredients.length,
        matchedIngredients: matched,
        missingIngredients: missing
      };
    });

    // Sort by match percentage descending
    scoredRecipes.sort((a, b) => b.matchPercentage - a.matchPercentage);

    return res.json({ results: scoredRecipes });
  } catch (err) {
    console.error('Error matching recipes:', err);
    return res.status(500).json({ error: 'Failed to calculate recipe matches.' });
  }
});

// Get single recipe
router.get('/:id', (req, res) => {
  const db = readDb();
  const recipe = db.recipes.find(r => r.id === req.params.id);
  if (!recipe) {
    return res.status(404).json({ error: 'Recipe not found.' });
  }
  return res.json({ recipe });
});

// Toggle Favorite
router.post('/favorite', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const { recipeId } = req.body;

  if (!recipeId) {
    return res.status(400).json({ error: 'Recipe ID required.' });
  }

  if (!db.favorites[userId]) {
    db.favorites[userId] = [];
  }

  const idx = db.favorites[userId].indexOf(recipeId);
  let isFavorite = false;
  if (idx >= 0) {
    db.favorites[userId].splice(idx, 1);
    isFavorite = false;
  } else {
    db.favorites[userId].push(recipeId);
    isFavorite = true;
  }

  writeDb(db);
  return res.json({ message: isFavorite ? 'Added to favorites' : 'Removed from favorites', isFavorite, favorites: db.favorites[userId] });
});

// Get user's favorites
router.get('/user/favorites', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const favIds = db.favorites[userId] || [];
  const favoriteRecipes = db.recipes.filter(r => favIds.includes(r.id));
  return res.json({ favorites: favoriteRecipes, favoriteIds: favIds });
});

export default router;
