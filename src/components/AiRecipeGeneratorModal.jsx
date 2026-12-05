import React, { useState } from 'react';
import { Sparkles, X, Clock, Flame, ChefHat, Check } from 'lucide-react';
import { api } from '../services/api';

const CUISINES = ['Any', 'Pakistani / Desi', 'Italian / Continental', 'Asian / Chinese', 'Mediterranean / Healthy'];
const DIETS = ['None', 'Halal', 'Vegetarian', 'Vegan', 'Keto', 'High Protein'];

export default function AiRecipeGeneratorModal({
  isOpen,
  onClose,
  pantry = [],
  onRecipeGenerated
}) {
  const [selectedIngredients, setSelectedIngredients] = useState(() =>
    pantry.slice(0, 5).map(p => p.name)
  );
  const [customIng, setCustomIng] = useState('');
  const [cuisine, setCuisine] = useState('Any');
  const [dietary, setDietary] = useState('None');
  const [timeLimit, setTimeLimit] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const toggleIngredient = (name) => {
    if (selectedIngredients.includes(name)) {
      setSelectedIngredients(selectedIngredients.filter(i => i !== name));
    } else {
      setSelectedIngredients([...selectedIngredients, name]);
    }
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    if (customIng.trim() && !selectedIngredients.includes(customIng.trim())) {
      setSelectedIngredients([...selectedIngredients, customIng.trim()]);
      setCustomIng('');
    }
  };

  const handleGenerate = async () => {
    if (selectedIngredients.length === 0) {
      setError('Please select at least one ingredient to cook with.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const apiKey = localStorage.getItem('ingredo_gemini_key') || '';
      const res = await api.ai.generateRecipe({
        ingredients: selectedIngredients,
        cuisine,
        dietary,
        timeLimit: Number(timeLimit),
        apiKey
      });

      if (res && res.recipe) {
        onRecipeGenerated(res.recipe);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Failed to generate recipe. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-emerald-600 to-teal-600 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-emerald-300" />
            <h3 className="text-xl font-extrabold tracking-tight">AI Recipe Creator</h3>
          </div>
          <p className="text-xs text-emerald-100 leading-relaxed">
            Tell Ingredo AI what ingredients you want to use, and our culinary intelligence will formulate a gourmet recipe.
          </p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
              {error}
            </div>
          )}

          {/* Available Pantry Ingredients */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select Ingredients From Pantry ({selectedIngredients.length} selected)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 bg-slate-50 rounded-2xl border border-slate-100">
              {pantry.length === 0 ? (
                <p className="text-xs text-slate-400 p-1">No ingredients in pantry. Type custom items below!</p>
              ) : (
                pantry.map((item) => {
                  const isSelected = selectedIngredients.includes(item.name);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleIngredient(item.name)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      <span>{item.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Add Custom Ingredient */}
          <form onSubmit={handleAddCustom} className="flex gap-2">
            <input
              type="text"
              placeholder="Or add another ingredient (e.g. Soy Sauce)..."
              value={customIng}
              onChange={(e) => setCustomIng(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customIng.trim()}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition"
            >
              Add
            </button>
          </form>

          {/* Filters Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Cuisine</label>
              <select
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {CUISINES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Diet</label>
              <select
                value={dietary}
                onChange={(e) => setDietary(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {DIETS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Max Time</label>
              <select
                value={timeLimit}
                onChange={(e) => setTimeLimit(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value={15}>15 mins</option>
                <option value={30}>30 mins</option>
                <option value={45}>45 mins</option>
                <option value={60}>60 mins</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
          >
            Cancel
          </button>

          <button
            onClick={handleGenerate}
            disabled={loading || selectedIngredients.length === 0}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-95 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/25 transition flex items-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Crafting Recipe...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>Generate Recipe with AI</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
