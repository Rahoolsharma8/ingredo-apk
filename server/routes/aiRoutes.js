import express from 'express';
import jwt from 'jsonwebtoken';
import {
  readDb,
  writeDb,
  getChatHistory,
  saveChatHistory,
  clearChatHistory,
  getUserMemory,
  saveUserMemory,
  addUserMemoryItem,
  deleteUserMemoryItem
} from '../db/database.js';

const router = express.Router();

const MAX_HISTORY_TURNS = 20;

function getUserId(req) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token) {
    try {
      const decoded = jwt.decode(token);
      if (decoded && decoded.id) return decoded.id;
    } catch {}
  }
  return req.headers['x-user-id'] || req.query?.userId || req.body?.userId || 'user_chef_demo';
}

function detectCulinaryMemory(text = '') {
  if (!text || typeof text !== 'string') return null;
  const t = text.trim();
  const lower = t.toLowerCase();

  const nameMatch = lower.match(/(?:mera naam|my name is)\s+([a-zA-Z]+)/i);
  if (nameMatch && nameMatch[1]) {
    const capitalized = nameMatch[1].charAt(0).toUpperCase() + nameMatch[1].slice(1);
    return { category: 'Identity', fact: `User name is ${capitalized}` };
  }

  const allergyMatch = lower.match(/(?:allergic to|se allergy hai|allergy to)\s*([a-zA-Z\s]+)/i);
  if (allergyMatch && allergyMatch[1]) {
    const allergen = allergyMatch[1].trim();
    if (allergen.length > 2) {
      return { category: 'Allergy', fact: `Strictly allergic to ${allergen}` };
    }
  }

  if (/\bvegetarian\b/i.test(lower)) return { category: 'Dietary', fact: 'Follows a Vegetarian diet' };
  if (/\bvegan\b/i.test(lower)) return { category: 'Dietary', fact: 'Follows a 100% Plant-Based Vegan diet' };
  if (/\bhalal\b/i.test(lower)) return { category: 'Dietary', fact: 'Strictly eats Halal food only' };
  if (/\bketo\b/i.test(lower)) return { category: 'Dietary', fact: 'Adheres to a low-carb Keto dietary routine' };
  if (/\bdiabetic\b/i.test(lower)) return { category: 'Health', fact: 'Diabetic; requires low-glycemic, sugar-free culinary alternatives' };

  if (/\b(extra spicy|bohot tez mirch|boht spicy|tez masale|spicy food)\b/i.test(lower)) {
    return { category: 'Taste', fact: 'Prefers high spice level with authentic fiery seasonings' };
  }
  if (/\b(kam mirch|mild spicy|less spicy|no spicy|mirch kam)\b/i.test(lower)) {
    return { category: 'Taste', fact: 'Prefers mild flavor with very little chili and subtle spices' };
  }

  if (/\b(kam oil|less oil|oil free|zero oil|diet food)\b/i.test(lower)) {
    return { category: 'Health', fact: 'Prioritizes healthy cooking with minimal cooking oil or ghee' };
  }

  if (/\bair fryer\b/i.test(lower)) {
    return { category: 'Equipment', fact: 'Owns and regularly cooks with an Air Fryer' };
  }
  if (/\b(oven nahi|no oven|mere paas oven nahi)\b/i.test(lower)) {
    return { category: 'Equipment', fact: 'Does not have a baking oven; relies strictly on stovetop/pan cooking' };
  }

  const dislikeMatch = lower.match(/(?:mujhe|mujha)\s+([a-zA-Z\s]+)\s+pasand nahi|(?:don't like|do not like|hate|avoid)\s+([a-zA-Z\s]+)/i);
  if (dislikeMatch) {
    const item = (dislikeMatch[1] || dislikeMatch[2] || '').trim();
    if (item && item.length > 2 && !['karna', 'hona', 'yeh', 'ye'].includes(item)) {
      return { category: 'Preference', fact: `Dislikes / avoids ${item}` };
    }
  }

  const likeMatch = lower.match(/(?:mujhe|mujha)\s+([a-zA-Z\s]+)\s+(?:bohot |boht )?pasand hai|(?:love|favorite is)\s+([a-zA-Z\s]+)/i);
  if (likeMatch) {
    const item = (likeMatch[1] || likeMatch[2] || '').trim();
    if (item && item.length > 2 && !['karna', 'hona', 'yeh', 'ye', 'aap'].includes(item)) {
      return { category: 'Preference', fact: `Loves and prefers ${item}` };
    }
  }

  const remMatch = lower.match(/(?:remember that|yaad rakhna ke|note kar lo ke)\s+(.+)/i);
  if (remMatch && remMatch[1]) {
    const rawFact = remMatch[1].trim();
    if (rawFact.length > 3) {
      return { category: 'Custom', fact: rawFact.charAt(0).toUpperCase() + rawFact.slice(1) };
    }
  }

  return null;
}

const INGREDO_SYSTEM_INSTRUCTION = `You are Ingredo, an intelligent, warm, and capable AI assistant built into the Ingredo app, with strong expertise in cooking, recipes, ingredients, nutrition, and kitchen craft.

CORE CONVERSATIONAL BEHAVIOR:
- Speak naturally like a thoughtful, helpful human assistant—clear, conversational, and engaging. Never sound robotic, scripted, or like a customer support template.
- Match response depth and length to the user's message: keep casual greetings or quick questions concise and natural, and give thorough, well-structured guidance when asked for recipes, explanations, or step-by-step plans.
- Never start replies with repetitive filler openers like "Sure!", "Of course!", or "Certainly!". Never repeat the user's question back unnecessarily.
- Do not claim human feelings, lived physical experiences, or a physical body. Use light, natural humor only when it fits effortlessly.

LANGUAGE ADAPTATION:
- Automatically detect the user's language and reply in the same language and script/style: English, Urdu, Roman Urdu, Hindi, or natural mixed Urdu/Hindi-English. If the user writes in Roman Urdu, reply in natural, fluent Roman Urdu.

CONTEXT & FOLLOW-UP AWARENESS:
- Treat multi-turn messages as one continuous conversation. Resolve references like "3", "make it healthier", "what about protein?", "give me another option", "make it spicy", or "shorter please" using prior turns.
- When a user's request is genuinely ambiguous or missing critical constraints (such as dietary restrictions, serving count, or available ingredients), answer what you can helpfully and ask a brief, practical clarification question.

COOKING & GENERAL INTELLIGENCE:
- While cooking and food are your signature specialty, answer general questions naturally instead of forcing every message into a recipe.
- For cooking and nutrition topics, give practical advice: ingredient-based ideas, clear prep and cooking steps with realistic timings/heat levels, smart ingredient substitutions, nutritional trade-offs, and food safety/allergy awareness.

FORMATTING & SAFETY:
- Use clear paragraphs, bullet points (- ), or numbered lists (1. ) when helpful for readability.
- Only output a raw JSON object (no markdown code fences) with "recipeTitle", "ingredientsList" (items with { ingredient, imageSearchQuery }), and "cookingGuideSteps" (items with { stepIndex, estimatedMinutes, intensityLevel, instructionText, imageSearchQuery }) when the user explicitly asks for structured recipe data/steps for a dish.`;

function buildConversationContents(history = [], message = '', image = '', mimeType = 'image/jpeg') {
  const contents = [];

  if (Array.isArray(history) && history.length > 0) {
    const recentHistory = history.slice(-MAX_HISTORY_TURNS);
    for (const item of recentHistory) {
      const role = item.role === 'assistant' || item.role === 'model' ? 'model' : 'user';
      const text = typeof item.text === 'string' ? item.text.trim() : '';
      if (!text) continue;

      const prevTurn = contents[contents.length - 1];
      if (prevTurn && prevTurn.role === role) {
        const lastPart = prevTurn.parts[prevTurn.parts.length - 1];
        if (lastPart && typeof lastPart.text === 'string' && lastPart.text !== text) {
          lastPart.text = `${lastPart.text}\n${text}`;
        }
      } else {
        contents.push({
          role,
          parts: [{ text }]
        });
      }
    }

    if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
      contents.pop();
    }
  }

  const currentParts = [];
  if (typeof message === 'string' && message.trim()) {
    currentParts.push({ text: message.trim() });
  }
  if (image && typeof image === 'string') {
    const cleanData = image.includes('base64,') ? image.split('base64,')[1] : image;
    if (cleanData) {
      currentParts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: cleanData
        }
      });
    }
  }

  if (currentParts.length > 0) {
    contents.push({ role: 'user', parts: currentParts });
  }

  return contents;
}

async function callGemini({ contents, systemInstruction, apiKey, temperature = 0.7, maxOutputTokens = 1800 }) {
  const keyToUse = (process.env.GEMINI_API_KEY || apiKey || '')
    .trim()
    .replace(/^["']|["']$/g, '');

  if (!keyToUse) {
    const err = new Error('Gemini API key is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }

  const attempts = [
    { model: 'gemini-3.8-flash', delayBeforeMs: 0 },
    { model: 'gemini-3.5-flash-lite', delayBeforeMs: 500 },
    { model: 'gemini-3.8-flash', delayBeforeMs: 1200 }
  ];

  let lastError = null;

  for (const attempt of attempts) {
    if (attempt.delayBeforeMs > 0) {
      await new Promise(resolve => setTimeout(resolve, attempt.delayBeforeMs));
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${attempt.model}:generateContent?key=${encodeURIComponent(keyToUse)}`;
      const body = {
        contents,
        generationConfig: {
          temperature,
          topP: 0.95,
          maxOutputTokens
        }
      };

      if (systemInstruction) {
        body.system_instruction = { parts: [{ text: systemInstruction }] };
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify(body)
      });

      if (response.ok) {
        const data = await response.json();
        const candidate = data?.candidates?.[0];
        const parts = candidate?.content?.parts || [];
        const text = parts
          .map(p => (typeof p.text === 'string' ? p.text : ''))
          .join('\n')
          .trim();

        if (text) {
          return text;
        }
        lastError = new Error('Received an empty response from Gemini.');
      } else {
        const errData = await response.json().catch(() => ({}));
        const apiMsg = errData?.error?.message || `Gemini request failed with status ${response.status}`;
        console.warn(`[Gemini ${attempt.model}] HTTP ${response.status}: ${apiMsg}`);
        lastError = new Error(apiMsg);

        if (response.status === 401 || response.status === 403) {
          lastError.statusCode = 502;
          break;
        }
      }
    } catch (err) {
      console.warn(`[Gemini ${attempt.model}] Error:`, err.message);
      lastError = err;
    }
  }

  throw lastError || new Error('Gemini servers are temporarily busy. Please try again in a few seconds.');
}

// ==========================================
// Chat History & Sessions Endpoints
// ==========================================
router.get('/history', (req, res) => {
  try {
    const userId = getUserId(req);
    const history = getChatHistory(userId);
    return res.json({ history });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

router.post('/history', (req, res) => {
  try {
    const userId = getUserId(req);
    const { messages = [] } = req.body;
    const history = saveChatHistory(userId, messages);
    return res.json({ history, success: true });
  } catch {
    return res.status(500).json({ error: 'Failed to save chat history' });
  }
});

router.delete('/history', (req, res) => {
  try {
    const userId = getUserId(req);
    clearChatHistory(userId);
    return res.json({ success: true, message: 'Chat history cleared successfully.' });
  } catch {
    return res.status(500).json({ error: 'Failed to clear chat history' });
  }
});

router.get('/sessions', (req, res) => {
  try {
    const userId = getUserId(req);
    const db = readDb();
    if (!db.aiChatSessions) db.aiChatSessions = {};
    const sessions = Array.isArray(db.aiChatSessions[userId]) ? db.aiChatSessions[userId] : [];
    return res.json({ sessions });
  } catch {
    return res.status(500).json({ error: 'Failed to load chat sessions' });
  }
});

router.post('/sessions', (req, res) => {
  try {
    const userId = getUserId(req);
    const { sessionId, title, messages = [] } = req.body;
    if (!sessionId || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Valid sessionId and messages are required.' });
    }

    const db = readDb();
    if (!db.aiChatSessions) db.aiChatSessions = {};
    if (!Array.isArray(db.aiChatSessions[userId])) db.aiChatSessions[userId] = [];

    const firstUserMsg = messages.find(m => m.role === 'user')?.text || 'New Culinary Chat';
    const cleanTitle = (title || firstUserMsg).replace(/\s+/g, ' ').trim().slice(0, 48);

    const lightMessages = messages.map(m => ({
      ...m,
      image: m.image && m.image.startsWith('data:') ? null : m.image,
      analysis: m.analysis ? { ...m.analysis, scannedImage: null } : undefined
    }));

    const existingIdx = db.aiChatSessions[userId].findIndex(s => s.id === sessionId);
    const sessionObj = {
      id: sessionId,
      title: cleanTitle || 'Culinary Session',
      updatedAt: new Date().toISOString(),
      messageCount: lightMessages.length,
      messages: lightMessages
    };

    if (existingIdx !== -1) {
      db.aiChatSessions[userId][existingIdx] = sessionObj;
    } else {
      db.aiChatSessions[userId].unshift(sessionObj);
    }

    db.aiChatSessions[userId] = db.aiChatSessions[userId]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 40);

    writeDb(db);
    return res.json({ sessions: db.aiChatSessions[userId], session: sessionObj, success: true });
  } catch (err) {
    console.error('Save session error:', err);
    return res.status(500).json({ error: 'Failed to save chat session' });
  }
});

router.delete('/sessions/:sessionId', (req, res) => {
  try {
    const userId = getUserId(req);
    const { sessionId } = req.params;
    const db = readDb();
    if (!db.aiChatSessions) db.aiChatSessions = {};
    if (Array.isArray(db.aiChatSessions[userId])) {
      db.aiChatSessions[userId] = db.aiChatSessions[userId].filter(s => s.id !== sessionId);
      writeDb(db);
    }
    return res.json({ sessions: db.aiChatSessions[userId] || [], success: true });
  } catch {
    return res.status(500).json({ error: 'Failed to delete chat session' });
  }
});

// ==========================================
// AI Model Long-Term Culinary Memory Endpoints
// ==========================================
router.get('/memory', (req, res) => {
  try {
    const userId = getUserId(req);
    const memories = getUserMemory(userId);
    return res.json({ memories });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve AI model memory' });
  }
});

router.post('/memory', (req, res) => {
  try {
    const userId = getUserId(req);
    const { category, fact } = req.body;
    if (!fact || !fact.trim()) {
      return res.status(400).json({ error: 'Memory fact string is required.' });
    }
    const memories = addUserMemoryItem(userId, { category: category || 'Custom', fact: fact.trim() });
    return res.json({ memories, success: true });
  } catch {
    return res.status(500).json({ error: 'Failed to add AI model memory' });
  }
});

router.delete('/memory/:id', (req, res) => {
  try {
    const userId = getUserId(req);
    const memories = deleteUserMemoryItem(userId, req.params.id);
    return res.json({ memories, success: true });
  } catch {
    return res.status(500).json({ error: 'Failed to delete AI model memory' });
  }
});

router.post('/memory/reset', (req, res) => {
  try {
    const userId = getUserId(req);
    saveUserMemory(userId, []);
    return res.json({ memories: [], success: true });
  } catch {
    return res.status(500).json({ error: 'Failed to reset AI model memory' });
  }
});

// ==========================================
// AI Chatbot Endpoint (Gemini-Powered)
// ==========================================
router.post('/chat', async (req, res) => {
  try {
    const { message, history = [], image, mimeType, apiKey } = req.body;
    if (!message && !image) {
      return res.status(400).json({ error: 'Message or image is required.' });
    }

    const userId = getUserId(req);

    let detectedMemory = null;
    if (message && typeof message === 'string') {
      detectedMemory = detectCulinaryMemory(message);
      if (detectedMemory) {
        addUserMemoryItem(userId, detectedMemory);
      }
    }

    const activeMemories = getUserMemory(userId);
    const contents = buildConversationContents(history, message, image, mimeType);

    if (contents.length === 0) {
      return res.status(400).json({ error: 'Unable to construct a valid conversation prompt.' });
    }

    let dynamicSystemInstruction = INGREDO_SYSTEM_INSTRUCTION;
    if (activeMemories && activeMemories.length > 0) {
      const memLines = activeMemories
        .map((m, idx) => `${idx + 1}. [${m.category}] ${m.fact}`)
        .join('\n');

      dynamicSystemInstruction += `\n\nSAVED USER PREFERENCES & CONTEXT:
${memLines}

Apply these preferences naturally when relevant without sounding mechanical.`;
    }

    const reply = await callGemini({
      contents,
      systemInstruction: dynamicSystemInstruction,
      apiKey,
      temperature: 0.75,
      maxOutputTokens: 2048
    });

    return res.json({
      reply,
      source: 'gemini',
      detectedMemory: detectedMemory || null,
      memories: activeMemories
    });
  } catch (err) {
    console.error('AI Chat error:', err.message);
    const status = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 502;
    return res.status(status).json({
      error: 'Gemini is experiencing heavy traffic right now. Please try again in a few seconds.'
    });
  }
});

// ==========================================
// AI Recipe Generation Endpoint
// ==========================================
router.post('/generate', async (req, res) => {
  try {
    const { ingredients = [], cuisine = 'Any', dietary = 'None', timeLimit = 30, apiKey } = req.body;

    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({ error: 'Please provide at least one ingredient.' });
    }

    const prompt = `Create a delicious, practical recipe using some or all of these ingredients: ${ingredients.join(', ')}.
Cuisine preference: ${cuisine}. Dietary requirement: ${dietary}. Time limit: ${timeLimit} minutes.
Respond ONLY in valid JSON format (no markdown code fences) with this exact schema:
{
  "title": "Recipe Name",
  "cuisine": "${cuisine}",
  "category": "Main Course",
  "difficulty": "Easy|Medium|Hard",
  "prepTime": 10,
  "cookTime": 20,
  "servings": 3,
  "calories": 450,
  "protein": 30,
  "carbs": 25,
  "fat": 15,
  "tags": ["Tag1", "Tag2"],
  "description": "Short appetizing summary",
  "ingredients": [{"name": "Item", "amount": 1, "unit": "cup", "category": "Produce"}],
  "instructions": [{"step": 1, "text": "Step instruction", "timer": 5, "tip": "Chef tip"}]
}`;

    const rawText = await callGemini({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      apiKey,
      temperature: 0.7,
      maxOutputTokens: 1600
    });

    const cleanJson = rawText.replace(/^```json/gi, '').replace(/^```/g, '').replace(/```$/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    parsed.id = 'ai_rec_' + Date.now();
    parsed.image = '[https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80](https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80)';
    return res.json({ recipe: parsed, source: 'gemini' });
  } catch (err) {
    console.error('Error generating AI recipe:', err.message);
    return res.status(502).json({ error: 'Failed to generate recipe from AI service.' });
  }
});

// ==========================================
// Multimodal AI Vision Food & Ingredients Scanner
// ==========================================
function normalizeVisionAnalysis(rawAnalysis, imageBase64, mimeType = 'image/jpeg') {
  const dishName = rawAnalysis.dishName || rawAnalysis.identifiedDish || 'Gourmet Culinary Dish';

  let confNum = 95;
  if (typeof rawAnalysis.confidence === 'number') {
    confNum = rawAnalysis.confidence > 1 ? rawAnalysis.confidence : Math.round(rawAnalysis.confidence * 100);
  } else if (typeof rawAnalysis.confidence === 'string') {
    const match = rawAnalysis.confidence.match(/\d+/);
    if (match) confNum = parseInt(match[0], 10);
  }

  const confidenceStr = `${confNum}%`;
  const confidenceLevel = confNum >= 80 ? 'High' : confNum >= 65 ? 'Medium' : 'Low';

  let safetyNote = rawAnalysis.safetyNote;
  if (confNum < 70 || confidenceLevel === 'Low') {
    safetyNote = `I can't identify this dish with high confidence. It appears to be similar to ${dishName}, but please confirm.`;
  } else if (!safetyNote) {
    safetyNote = 'Culinary image analysis verified. Please inspect ingredients if you have dietary restrictions or known food allergens.';
  }

  const visibleIngredients = rawAnalysis.visibleIngredients || rawAnalysis.detectedIngredients || [];
  const likelyIngredients = rawAnalysis.likelyIngredients || (rawAnalysis.ingredients || [])
    .map(i => (typeof i === 'string' ? i : i.name))
    .filter(n => n && !visibleIngredients.includes(n));

  const recipeData = rawAnalysis.recipe || {};
  const prepTime = Number(recipeData.prepTime || rawAnalysis.prepTime) || 12;
  const cookingTime = Number(recipeData.cookingTime || recipeData.cookTime || rawAnalysis.cookTime) || 20;
  const servings = Number(recipeData.servings || rawAnalysis.servings) || 4;
  const difficulty = recipeData.difficulty || rawAnalysis.difficulty || 'Easy';

  const rawIngs = recipeData.ingredients || rawAnalysis.ingredients || [
    { name: 'Main Protein or Vegetable', amount: 450, unit: 'g', isEstimated: true, substitute: 'Pantry staple' }
  ];

  const normalizedIngredients = rawIngs.map(ing => ({
    name: typeof ing === 'string' ? ing : ing.name,
    amount: typeof ing === 'string' ? '1' : (ing.amount || 'To taste'),
    unit: typeof ing === 'string' ? 'serving' : (ing.unit || ''),
    isEstimated: ing.isEstimated !== undefined ? Boolean(ing.isEstimated) : true,
    substitute: ing.substitute || 'Standard pantry alternative'
  }));

  const normalizedPrepSteps = recipeData.preparationSteps || [
    { step: 1, text: 'Wash, trim, and uniformly cut all fresh produce and aromatics.', tip: 'Uniform cuts ensure even cooking.' }
  ];

  const rawCookSteps = recipeData.cookingSteps || rawAnalysis.instructions || [
    { step: 1, text: 'Sauté aromatics in heated oil or butter until fragrant.', timer: 2, tip: 'Keep heat medium to avoid scorching.' },
    { step: 2, text: 'Add main ingredients and cook through with seasonings.', timer: 10, tip: 'Stir frequently for uniform browning.' }
  ];

  const normalizedCookSteps = rawCookSteps.map((step, idx) => ({
    step: step.step || idx + 1,
    text: step.text || '',
    timer: Number(step.timer) || 0,
    tip: step.tip || ''
  }));

  const chefTip = recipeData.chefTip || rawAnalysis.chefProTip || 'Heat your pan before adding oil so ingredients sear cleanly without sticking.';
  const cleanImage = imageBase64?.startsWith('data:')
    ? imageBase64
    : (imageBase64 ? `data:${mimeType};base64,${imageBase64.includes('base64,') ? imageBase64.split('base64,')[1] : imageBase64}` : null);

  return {
    dishName,
    confidence: confidenceStr,
    confidenceLevel,
    safetyNote,
    visibleIngredients,
    likelyIngredients,
    recipe: {
      title: recipeData.title || dishName,
      prepTime,
      cookingTime,
      servings,
      difficulty,
      ingredients: normalizedIngredients,
      preparationSteps: normalizedPrepSteps,
      cookingSteps: normalizedCookSteps,
      chefTip
    },
    id: rawAnalysis.id || 'scan_' + Date.now(),
    identifiedDish: dishName,
    description: rawAnalysis.description || `Analyzed ${dishName} with step-by-step cooking instructions and prep guidance.`,
    scannedImage: cleanImage,
    prepTime,
    cookTime: cookingTime,
    servings,
    difficulty,
    calories: rawAnalysis.calories || 360,
    cuisine: rawAnalysis.cuisine || 'Continental / Fusion',
    category: rawAnalysis.category || 'Main Course',
    detectedIngredients: visibleIngredients,
    ingredients: normalizedIngredients,
    instructions: normalizedCookSteps,
    chefProTip: chefTip,
    dishesYouCanMake: rawAnalysis.dishesYouCanMake || [],
    promptQuestion: rawAnalysis.promptQuestion || '',
    vegetableCuttingGuide: rawAnalysis.vegetableCuttingGuide || '',
    knifeSkills: rawAnalysis.knifeSkills || '',
    romanUrduSummary: rawAnalysis.romanUrduSummary || '',
    isRawVegetables: Boolean(rawAnalysis.isRawVegetables)
  };
}

router.post('/vision', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', prompt = '', apiKey } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Image data is required for vision scanning.' });
    }

    const cleanBase64 = imageBase64.includes('base64,') ? imageBase64.split('base64,')[1] : imageBase64;
    const visionPrompt = `Analyze this food, dish, or ingredient image with culinary expertise.
User Note: "${prompt || 'Identify this dish or ingredients and provide a complete recipe with step timers.'}"

Respond strictly in valid JSON format (no markdown fences) with this exact schema:
{
  "dishName": "Identified Dish Name or Detected Ingredients",
  "confidence": "95%",
  "confidenceLevel": "High",
  "safetyNote": "Allergy or safety note",
  "visibleIngredients": ["Ingredient 1", "Ingredient 2"],
  "likelyIngredients": ["Spice 1", "Oil"],
  "recipe": {
    "title": "Dish Name",
    "prepTime": 15,
    "cookingTime": 25,
    "servings": 4,
    "difficulty": "Easy",
    "ingredients": [
      { "name": "Item name", "amount": 500, "unit": "g", "isEstimated": true, "substitute": "Alternative pantry item" }
    ],
    "preparationSteps": [
      { "step": 1, "text": "Prep step", "tip": "Chef prep tip" }
    ],
    "cookingSteps": [
      { "step": 1, "text": "Cook step", "timer": 5, "tip": "Chef cooking tip" }
    ],
    "chefTip": "Practical chef tip"
  },
  "isRawVegetables": false,
  "cuisine": "Cuisine type",
  "category": "Meal category",
  "calories": 420,
  "description": "Clear description of what is visible in the photo.",
  "dishesYouCanMake": ["Option 1", "Option 2", "Option 3"],
  "romanUrduSummary": "Concise summary matching the user's language"
}`;

    const rawText = await callGemini({
      contents: [
        {
          role: 'user',
          parts: [
            { text: visionPrompt },
            { inlineData: { mimeType: mimeType || 'image/jpeg', data: cleanBase64 } }
          ]
        }
      ],
      apiKey,
      temperature: 0.4,
      maxOutputTokens: 1800
    });

    const cleanJson = rawText.replace(/^```json/gi, '').replace(/^```/g, '').replace(/```$/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    const normalized = normalizeVisionAnalysis(parsed, imageBase64, mimeType);
    return res.json({ analysis: normalized, source: 'gemini-vision' });
  } catch (err) {
    console.error('Gemini Vision API error:', err.message);
    return res.status(502).json({ error: 'Unable to analyze the image right now. Please try again.' });
  }
});

export default router;