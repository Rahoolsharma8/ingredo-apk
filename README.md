# Ingredo AI - Smart Culinary Assistant 🍳🤖
> **Final Year Project (FYP)**  
> An intelligent fullstack culinary assistant that prevents food waste, matches gourmet recipes to available pantry staples, guides cooking hands-free via voice, plans weekly meals, and generates supermarket shopping lists.

---

## 🌟 Key Highlights & Features

### 1. 🥫 Smart Pantry & Fridge Tracker
- Track existing fridge & pantry staples with exact quantities, categories, and expiration dates.
- **Smart Expiration Alerts:** Color-coded fresh (green), expiring soon (<3 days, yellow), and expired (red) badges.
- **Voice-Powered Input:** Add ingredients by speaking into your microphone using the Web Speech API.
- **1-Click Quick-Add:** Instantly add standard kitchen staples (Chicken, Rice, Garlic, Tomatoes, Oil, Eggs).

### 2. ⚡ AI Recipe Matching Engine
- Dynamically calculates overlap percentage (e.g. `90% Match - 6 of 7 ingredients available`) against your current pantry.
- Highlights missing ingredients with a **1-click "+ Add to Grocery List"** button.
- Advanced filtering by **Cuisine** (Pakistani/Desi, Italian, Asian, Mediterranean), **Category**, and **Dietary Tags** (Halal, Keto, Vegetarian, Vegan, Gluten-Free).

### 3. 🧠 Dynamic AI Recipe Formulation (Google Gemini + Offline Culinary Engine)
- Formulate custom chef-grade recipes based on whatever items you check in your pantry.
- Supports **Google Gemini API** for live generative AI recipes, with an **Autonomous Built-in Culinary Intelligence Fallback** that guarantees 100% functionality during university presentations without needing an API key or internet!

### 4. 🎙️ Hands-Free Cooking Mode (Chef Mode)
- Fullscreen, distraction-free view with large typography designed for kitchen counters.
- **Text-to-Speech Voice Guidance:** Automatically or manually narrates each step aloud so your hands stay clean.
- **Interactive Step Countdown Timers:** Dedicated timers with play/pause and chime notifications.
- Step-by-step progress tracking with celebration finish.

### 5. 📅 7-Day Weekly Meal Planner
- Organize meals for Monday through Sunday across Breakfast, Lunch, and Dinner.
- 1-click recipe assignment from your library or custom meal inputs.
- **"Auto-Fill AI Schedule":** Generates a balanced weekly menu in one click.
- **"Generate Weekly Grocery List":** Aggregates all ingredients needed for the entire week into your shopping cart.

### 6. 🛒 Smart Grocery List (Organized by Supermarket Aisle)
- Automatically arranges items by supermarket aisles: *Produce, Dairy & Eggs, Meat & Poultry, Grains & Staples, Spices & Herbs, Sauces & Oils*.
- Strike-through checkbox tracking as you shop.
- 1-click **"Copy to Clipboard"** (to paste in WhatsApp/Notes) or **"Print Slip"**.

### 7. 👨‍🍳 24/7 "Chef Ingredo" AI Culinary Co-Pilot
- Interactive floating chat drawer ready to solve kitchen dilemmas.
- Instant advice on substitutions (*"What can I use instead of buttermilk?"*), kitchen rescues (*"How to fix too salty gravy?"*), flavor pairings, and cooking tips.

### 8. 🔐 Fullstack Authentication & Security
- Complete User Registration & Login system.
- Secure **JWT (JSON Web Tokens)** authentication and **bcrypt password hashing**.
- Pre-configured 1-click demo chef account (`chef@ingredo.ai` / `password123`) for presentation convenience.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend Framework** | React 18 (Vite) |
| **Styling & UI** | Tailwind CSS, Lucide React, Glassmorphism UI |
| **Voice & Audio** | Web Speech API (SpeechSynthesis & SpeechRecognition) |
| **Backend Server** | Node.js, Express.js REST API |
| **Authentication** | JWT (jsonwebtoken), Bcryptjs |
| **Database** | Persistent JSON Store (`server/data/db.json`) |
| **AI Integration** | Google Gemini API (1.5 Flash / 2.0) + Intelligent Culinary Fallback |

---

## 🚀 How to Run the Project

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Fullstack Application (Frontend + Backend)
A single command launches both the Express backend (port 5000) and the Vite frontend (port 5173):
```bash
npm run dev
```

Open your browser and navigate to:
```
http://localhost:5173
```

---

## 🔑 Demo Login Credentials

For testing and university FYP presentation, use the pre-seeded chef account:
- **Email:** `chef@ingredo.ai`
- **Password:** `password123`

*(You can also register a new account or click the "1-Click Demo Login" button directly in the sign-in modal!)*

---

## 📡 REST API Endpoints Overview

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register new user account |
| `POST` | `/api/auth/login` | Log in and receive JWT token |
| `GET` | `/api/auth/me` | Fetch authenticated user profile |
| `GET` | `/api/pantry` | Retrieve user's pantry ingredients |
| `POST` | `/api/pantry` | Add ingredient with quantity & expiry |
| `PUT` | `/api/pantry/:id` | Update ingredient quantity or expiry |
| `DELETE` | `/api/pantry/:id` | Remove ingredient from pantry |
| `GET` | `/api/recipes` | List recipes with cuisine & diet filters |
| `POST` | `/api/recipes/match` | Calculate recipe match % from pantry |
| `POST` | `/api/recipes/favorite`| Bookmark / unbookmark recipe |
| `GET` | `/api/mealplan` | Get weekly 7-day meal plan |
| `POST` | `/api/mealplan` | Update meal plan slots |
| `GET` | `/api/grocery` | Fetch categorized shopping list |
| `POST` | `/api/grocery` | Add items / batch add missing ingredients |
| `PUT` | `/api/grocery/:id/toggle` | Toggle item checked state |
| `POST` | `/api/ai/generate` | AI recipe generation |
| `POST` | `/api/ai/chat` | Chef Ingredo culinary chatbot |
