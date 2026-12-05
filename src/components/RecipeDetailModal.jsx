import React, { useState } from 'react';
import { X, Clock, Flame, Users, ChefHat, Check, ShoppingCart, Play, Sparkles } from 'lucide-react';

export default function RecipeDetailModal({
  recipe,
  pantry = [],
  isOpen,
  onClose,
  onStartCooking,
  onAddMissingToGrocery
}) {
  if (!isOpen || !recipe) return null;

  const initialServings = recipe.servings || 4;
  const [servings, setServings] = useState(initialServings);
  const scale = servings / initialServings;

  const isAvailableInPantry = (ingName) => {
    return pantry.some(p => p.name.toLowerCase().includes(ingName.toLowerCase()) || ingName.toLowerCase().includes(p.name.toLowerCase()));
  };

  const missingIngredients = recipe.ingredients.filter(ing => !isAvailableInPantry(ing.name));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Hero Header with Image */}
        <div className="relative h-64 sm:h-72 w-full flex-shrink-0 bg-slate-900">
          <img
            src={recipe.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80'}
            alt={recipe.title}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white backdrop-blur-md transition"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title & Metadata on Image */}
          <div className="absolute bottom-4 left-6 right-6 text-white">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-xs font-bold shadow-md">
                {recipe.cuisine}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white/20 backdrop-blur-md text-white text-xs font-medium">
                {recipe.difficulty}
              </span>
              {recipe.tags && recipe.tags.map((t, i) => (
                <span key={i} className="px-2.5 py-1 rounded-lg bg-black/40 backdrop-blur-md text-emerald-300 text-xs font-medium">
                  {t}
                </span>
              ))}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-md">
              {recipe.title}
            </h2>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Key Metrics Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <div className="flex items-center justify-center gap-1.5 text-slate-400 text-xs font-bold uppercase">
                <Clock className="w-3.5 h-3.5" /> Prep Time
              </div>
              <p className="text-lg font-extrabold text-slate-800 mt-0.5">{recipe.prepTime} mins</p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <div className="flex items-center justify-center gap-1.5 text-slate-400 text-xs font-bold uppercase">
                <Clock className="w-3.5 h-3.5" /> Cook Time
              </div>
              <p className="text-lg font-extrabold text-slate-800 mt-0.5">{recipe.cookTime} mins</p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <div className="flex items-center justify-center gap-1.5 text-slate-400 text-xs font-bold uppercase">
                <Flame className="w-3.5 h-3.5 text-amber-500" /> Calories
              </div>
              <p className="text-lg font-extrabold text-slate-800 mt-0.5">{Math.round(recipe.calories * scale)} kcal</p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
              <div className="flex items-center justify-center gap-1.5 text-slate-400 text-xs font-bold uppercase">
                <Users className="w-3.5 h-3.5 text-emerald-500" /> Servings
              </div>
              <div className="flex items-center justify-center gap-2 mt-0.5 font-extrabold text-slate-800">
                <button
                  onClick={() => setServings(Math.max(1, servings - 1))}
                  className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-center hover:bg-slate-100"
                >
                  -
                </button>
                <span>{servings}</span>
                <button
                  onClick={() => setServings(servings + 1)}
                  className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-center hover:bg-slate-100"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Nutrition Macro Bar */}
          <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4">
            <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              Nutritional Macros Breakdown (Per Serving)
            </h4>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-white rounded-xl p-2.5 shadow-sm border border-emerald-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Protein</span>
                <p className="text-base font-extrabold text-emerald-700">{recipe.protein || 25}g</p>
              </div>
              <div className="bg-white rounded-xl p-2.5 shadow-sm border border-emerald-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Carbohydrates</span>
                <p className="text-base font-extrabold text-blue-600">{recipe.carbs || 30}g</p>
              </div>
              <div className="bg-white rounded-xl p-2.5 shadow-sm border border-emerald-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Healthy Fats</span>
                <p className="text-base font-extrabold text-amber-600">{recipe.fat || 15}g</p>
              </div>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-slate-600 leading-relaxed">
            {recipe.description}
          </p>

          {/* Ingredients Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Ingredients ({recipe.ingredients.length})
              </h4>
              {missingIngredients.length > 0 && (
                <button
                  onClick={() => onAddMissingToGrocery(missingIngredients)}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  + Add {missingIngredients.length} missing to Grocery List
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recipe.ingredients.map((ing, i) => {
                const inPantry = isAvailableInPantry(ing.name);
                const scaledAmount = typeof ing.amount === 'number'
                  ? Math.round(ing.amount * scale * 10) / 10
                  : ing.amount;

                return (
                  <div
                    key={i}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs transition ${
                      inPantry
                        ? 'bg-emerald-50/40 border-emerald-200 text-slate-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                        inPantry ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                      }`}>
                        {inPantry ? <Check className="w-3 h-3" /> : '•'}
                      </span>
                      <span className="font-semibold">{ing.name}</span>
                    </div>
                    <span className="font-bold text-slate-700">
                      {scaledAmount} {ing.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instructions Preview */}
          <div>
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
              Preparation Steps ({recipe.instructions ? recipe.instructions.length : 0})
            </h4>
            <div className="space-y-3">
              {recipe.instructions && recipe.instructions.map((inst, i) => (
                <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-xl bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                    {inst.step}
                  </div>
                  <div className="flex-1 text-xs">
                    <p className="text-slate-800 font-medium leading-relaxed">{inst.text}</p>
                    {inst.tip && (
                      <p className="text-emerald-700 mt-1 font-semibold flex items-center gap-1 text-[11px]">
                        💡 Chef Tip: {inst.tip}
                      </p>
                    )}
                  </div>
                  {inst.timer > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold flex items-center gap-1 flex-shrink-0">
                      <Clock className="w-3 h-3" /> {inst.timer}m
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-100 transition"
          >
            Close
          </button>

          <button
            onClick={() => {
              onClose();
              onStartCooking(recipe);
            }}
            className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-600/25 transition flex items-center gap-2 active:scale-95"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Hands-Free Cooking Mode</span>
          </button>
        </div>
      </div>
    </div>
  );
}
