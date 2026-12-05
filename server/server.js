import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js';
import pantryRoutes from './routes/pantryRoutes.js';
import recipeRoutes from './routes/recipeRoutes.js';
import mealPlanRoutes from './routes/mealPlanRoutes.js';
import groceryRoutes from './routes/groceryRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import marketplaceRoutes from './routes/marketplaceRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/pantry', pantryRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/mealplan', mealPlanRoutes);
app.use('/api/grocery', groceryRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/marketplace', marketplaceRoutes);


// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Ingredo AI Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Serve frontend in production
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(distPath, 'index.html'), (err) => {
      if (err) {
        res.status(200).send('Ingredo AI Server running. Vite dev server runs at http://localhost:5173');
      }
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Ingredo AI Server listening on http://0.0.0.0:${PORT} (http://localhost:${PORT})`);
});
