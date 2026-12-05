const BASE_URL = '/api';

function getAuthHeader() {
  const token = localStorage.getItem('ingredo_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, config);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP error ${res.status}`);
    }
    return data;
  } catch (err) {
    console.error(`API Error on [${options.method || 'GET'} ${endpoint}]:`, err.message);
    throw err;
  }
}

export const api = {
  // Auth & Subscription
  auth: {
    login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    googleLogin: (data) => request('/auth/google', { method: 'POST', body: JSON.stringify(data) }),
    register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    verifyOtp: (data) => request('/auth/verify-otp', { method: 'POST', body: JSON.stringify(data) }),
    resendOtp: (data) => request('/auth/resend-otp', { method: 'POST', body: JSON.stringify(data) }),
    forgotPassword: (data) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify(data) }),
    resetPassword: (data) => request('/auth/reset-password', { method: 'POST', body: JSON.stringify(data) }),
    initiateSubscription: (data) => request('/auth/subscribe/initiate', { method: 'POST', body: JSON.stringify(data) }),
    confirmSubscription: (data) => request('/auth/subscribe/confirm', { method: 'POST', body: JSON.stringify(data) }),
    me: () => request('/auth/me'),
  },

  // Pantry
  pantry: {
    getAll: () => request('/pantry'),
    add: (item) => request('/pantry', { method: 'POST', body: JSON.stringify(item) }),
    batchAdd: (items) => request('/pantry/batch', { method: 'POST', body: JSON.stringify({ items }) }),
    update: (id, updates) => request(`/pantry/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
    delete: (id) => request(`/pantry/${id}`, { method: 'DELETE' }),
  },

  // Recipes
  recipes: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/recipes${qs ? `?${qs}` : ''}`);
    },
    getById: (id) => request(`/recipes/${id}`),
    match: (ingredients) => request('/recipes/match', { method: 'POST', body: JSON.stringify({ ingredients }) }),
    toggleFavorite: (recipeId) => request('/recipes/favorite', { method: 'POST', body: JSON.stringify({ recipeId }) }),
    getFavorites: () => request('/recipes/user/favorites'),
  },

  // Meal Plan
  mealPlan: {
    get: () => request('/mealplan'),
    save: (mealPlan) => request('/mealplan', { method: 'POST', body: JSON.stringify({ mealPlan }) }),
    assign: (day, slot, recipeTitle) => request('/mealplan/assign', { method: 'POST', body: JSON.stringify({ day, slot, recipeTitle }) }),
  },

  // Grocery
  grocery: {
    getAll: () => request('/grocery'),
    add: (item) => request('/grocery', { method: 'POST', body: JSON.stringify(item) }),
    batchAdd: (items) => request('/grocery/batch', { method: 'POST', body: JSON.stringify({ items }) }),
    toggle: (id) => request(`/grocery/${id}/toggle`, { method: 'PUT' }),
    delete: (id) => request(`/grocery/${id}`, { method: 'DELETE' }),
    clearChecked: () => request('/grocery/actions/clear-checked', { method: 'DELETE' }),
  },

  // AI
  ai: {
    generateRecipe: (data) => request('/ai/generate', { method: 'POST', body: JSON.stringify(data) }),
    chat: (data) => request('/ai/chat', { method: 'POST', body: JSON.stringify(data) }),
    scanVision: (data) => request('/ai/vision', { method: 'POST', body: JSON.stringify(data) }),
    getSessions: (userId) => request(`/ai/sessions${userId ? `?userId=${userId}` : ''}`),
    saveSession: (sessionData) => request('/ai/sessions', { method: 'POST', body: JSON.stringify(sessionData) }),
    deleteSession: (sessionId, userId) => request(`/ai/sessions/${encodeURIComponent(sessionId)}${userId ? `?userId=${userId}` : ''}`, { method: 'DELETE' }),
    getHistory: (userId) => request(`/ai/history${userId ? `?userId=${userId}` : ''}`),
    saveHistory: (messages, userId) => request('/ai/history', { method: 'POST', body: JSON.stringify({ messages, userId }) }),
    clearHistory: (userId) => request(`/ai/history${userId ? `?userId=${userId}` : ''}`, { method: 'DELETE' }),
    getMemory: (userId) => request(`/ai/memory${userId ? `?userId=${userId}` : ''}`),
    addMemory: (data) => request('/ai/memory', { method: 'POST', body: JSON.stringify(data) }),
    deleteMemory: (id, userId) => request(`/ai/memory/${id}${userId ? `?userId=${userId}` : ''}`, { method: 'DELETE' }),
    resetMemory: (userId) => request('/ai/memory/reset', { method: 'POST', body: JSON.stringify({ userId }) }),
  },

  // Fiverr-Style Chef Marketplace
  marketplace: {
    getGigs: (params = {}) => {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
      );
      const qs = new URLSearchParams(cleanParams).toString();
      return request(`/marketplace/gigs${qs ? `?${qs}` : ''}`);
    },
    getGigById: (id) => request(`/marketplace/gigs/${id}`),
    createGig: (data) => request('/marketplace/gigs', { method: 'POST', body: JSON.stringify(data) }),
    updateGig: (id, data) => request(`/marketplace/gigs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteGig: (id) => request(`/marketplace/gigs/${id}`, { method: 'DELETE' }),
    getOrders: () => request('/marketplace/orders'),
    placeOrder: (data) => request('/marketplace/orders', { method: 'POST', body: JSON.stringify(data) }),
    updateOrderStatus: (id, status) => request(`/marketplace/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
    getPayouts: () => request('/marketplace/payouts'),
    requestPayout: (data) => request('/marketplace/payout', { method: 'POST', body: JSON.stringify(data) }),
    getInbox: () => request('/marketplace/chat/inbox/all'),
    getChat: (threadId) => request(`/marketplace/chat/${encodeURIComponent(threadId)}`),
    sendChat: (payload, fallbackText) => {
      const body = typeof payload === 'string'
        ? { threadId: payload, text: fallbackText }
        : payload;
      return request('/marketplace/chat', { method: 'POST', body: JSON.stringify(body) });
    },
  }
};