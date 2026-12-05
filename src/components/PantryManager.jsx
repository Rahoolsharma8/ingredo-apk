import React, { useState } from 'react';
import { Plus, Trash2, Mic, MicOff, AlertCircle, Calendar, Sparkles, Filter, CheckCircle2 } from 'lucide-react';
import { speechService } from '../services/speechService';

const CATEGORIES = [
  'All',
  'Vegetables',
  'Meat & Poultry',
  'Dairy',
  'Grains & Staples',
  'Spices & Herbs',
  'Sauces & Oils',
  'Fruits'
];

const POPULAR_STAPLES = [
  { name: 'Chicken', category: 'Meat & Poultry', unit: 'g', qty: 500 },
  { name: 'Tomatoes', category: 'Vegetables', unit: 'pcs', qty: 4 },
  { name: 'Garlic', category: 'Spices & Herbs', unit: 'cloves', qty: 6 },
  { name: 'Eggs', category: 'Dairy', unit: 'pcs', qty: 6 },
  { name: 'Basmati Rice', category: 'Grains & Staples', unit: 'kg', qty: 1 },
  { name: 'Onions', category: 'Vegetables', unit: 'pcs', qty: 3 },
  { name: 'Cooking Oil', category: 'Sauces & Oils', unit: 'bottle', qty: 1 },
  { name: 'Green Chilies', category: 'Vegetables', unit: 'pcs', qty: 5 },
  { name: 'Potatoes', category: 'Vegetables', unit: 'pcs', qty: 4 },
  { name: 'Yogurt', category: 'Dairy', unit: 'cup', qty: 1 },
];

export default function PantryManager({ pantry = [], onAddItem, onDeleteItem, onUpdateItem, onFindRecipesForPantry }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add form fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Vegetables');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('pcs');
  const [expiryDate, setExpiryDate] = useState('');
  const [isListening, setIsListening] = useState(false);

  // Calculate expiration status
  const getExpiryStatus = (dateStr) => {
    if (!dateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(dateStr);
    exp.setHours(0, 0, 0, 0);
    const diffTime = exp - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { label: `Expired ${Math.abs(diffDays)}d ago`, color: 'bg-rose-100 text-rose-800 border-rose-200', type: 'expired' };
    } else if (diffDays === 0) {
      return { label: 'Expires today!', color: 'bg-amber-100 text-amber-800 border-amber-300 font-bold', type: 'urgent' };
    } else if (diffDays <= 3) {
      return { label: `Expires in ${diffDays}d`, color: 'bg-amber-50 text-amber-800 border-amber-200', type: 'warning' };
    } else {
      return { label: `${diffDays} days fresh`, color: 'bg-emerald-50 text-emerald-700 border-emerald-200', type: 'fresh' };
    }
  };

  const handleVoiceInput = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    setIsListening(true);
    speechService.startListening(
      (transcript) => {
        setIsListening(false);
        if (transcript) {
          setName(transcript);
          setShowAddForm(true);
        }
      },
      (err) => {
        setIsListening(false);
        console.warn('Voice error:', err);
      }
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddItem({
      name: name.trim(),
      category,
      quantity: Number(quantity) || 1,
      unit,
      expiryDate: expiryDate || null
    });

    setName('');
    setQuantity(1);
    setExpiryDate('');
    setShowAddForm(false);
  };

  const filteredPantry = pantry.filter(item => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const expiringSoonCount = pantry.filter(item => {
    const status = getExpiryStatus(item.expiryDate);
    return status && (status.type === 'warning' || status.type === 'urgent' || status.type === 'expired');
  }).length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Expiry Warning */}
      {expiringSoonCount > 0 && (
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-l-4 border-amber-500 p-4 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-amber-900">
                {expiringSoonCount} item{expiringSoonCount > 1 ? 's' : ''} expiring soon or expired!
              </p>
              <p className="text-xs text-amber-700">Cook with these items today to avoid food waste.</p>
            </div>
          </div>
          <button
            onClick={onFindRecipesForPantry}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-sm transition flex items-center gap-1.5 flex-shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Find Recipes Now
          </button>
        </div>
      )}

      {/* Hero / Action Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Your Smart Pantry & Fridge</h2>
          <p className="text-sm text-slate-500 mt-1">
            Keep track of what you have at home. Ingredo AI matches recipes to minimize trips to the market.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Voice Input Button */}
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`p-2.5 rounded-xl border font-semibold text-xs flex items-center gap-1.5 transition ${
              isListening
                ? 'bg-rose-50 border-rose-300 text-rose-600 animate-pulse'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
            title="Speak ingredient name"
          >
            {isListening ? <MicOff className="w-4 h-4 text-rose-600" /> : <Mic className="w-4 h-4 text-emerald-600" />}
            <span>{isListening ? 'Listening...' : 'Voice Add'}</span>
          </button>

          {/* Add Item Button */}
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Ingredient</span>
          </button>

          {/* Smart Match CTA */}
          <button
            onClick={onFindRecipesForPantry}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Match Recipes ({pantry.length})</span>
          </button>
        </div>
      </div>

      {/* Quick Add Popular Staples Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
          Quick-Add Staples (1-Click)
        </p>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {POPULAR_STAPLES.map((staple, i) => {
            const isAlreadyInPantry = pantry.some(p => p.name.toLowerCase() === staple.name.toLowerCase());
            return (
              <button
                key={i}
                onClick={() => onAddItem({ ...staple, quantity: staple.qty })}
                className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium border transition flex items-center gap-1.5 ${
                  isAlreadyInPantry
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300'
                }`}
              >
                {isAlreadyInPantry ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Plus className="w-3 h-3 text-slate-400" />}
                <span>{staple.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Add Ingredient Form Drawer */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-5 animate-fadeIn space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-emerald-900">Add New Ingredient to Pantry</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Chicken Breast, Garlic, Rice"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {CATEGORIES.filter(c => c !== 'All').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Quantity & Unit</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-16 px-2 py-2 bg-white border border-slate-200 rounded-xl text-xs text-center focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-2 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="pcs">pcs</option>
                  <option value="g">g</option>
                  <option value="kg">kg</option>
                  <option value="cup">cup</option>
                  <option value="tbsp">tbsp</option>
                  <option value="tsp">tsp</option>
                  <option value="L">L</option>
                  <option value="ml">ml</option>
                  <option value="bottle">bottle</option>
                  <option value="cloves">cloves</option>
                  <option value="bunch">bunch</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Expiry Date (Opt.)</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition"
            >
              Save to Pantry
            </button>
          </div>
        </form>
      )}

      {/* Category Tabs & Search Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <input
            type="text"
            placeholder="Search pantry items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Pantry Grid Cards */}
      {filteredPantry.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <div className="w-16 h-16 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
            <Filter className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No ingredients found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery || selectedCategory !== 'All'
              ? 'Try changing your category or search filter.'
              : 'Your pantry is empty. Use the quick-add buttons or click "Add Ingredient" to start tracking!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredPantry.map((item) => {
            const exp = getExpiryStatus(item.expiryDate);
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-4 border border-slate-200/90 hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between relative"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {item.category}
                      </span>
                      <h4 className="font-bold text-slate-900 text-base group-hover:text-emerald-700 transition">
                        {item.name}
                      </h4>
                    </div>
                    <button
                      onClick={() => onDeleteItem(item.id)}
                      className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition"
                      title="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quantity adjustment */}
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                    <span className="font-medium">Quantity:</span>
                    <div className="flex items-center gap-2 font-bold text-slate-900">
                      <button
                        onClick={() => onUpdateItem(item.id, { quantity: Math.max(0.5, (Number(item.quantity) || 1) - 1) })}
                        className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 text-slate-700 font-bold"
                      >
                        -
                      </button>
                      <span>{item.quantity} {item.unit}</span>
                      <button
                        onClick={() => onUpdateItem(item.id, { quantity: (Number(item.quantity) || 1) + 1 })}
                        className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 text-slate-700 font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expiration Tag */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  {exp ? (
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold flex items-center gap-1 ${exp.color}`}>
                      <Calendar className="w-3 h-3" />
                      {exp.label}
                    </span>
                  ) : (
                    <span className="text-slate-400 text-[10px]">No expiry date</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
