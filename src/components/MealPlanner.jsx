import React, { useState } from 'react';
import { Calendar, Plus, Trash2, ShoppingBag, Sparkles, Check, ChevronDown, RotateCcw } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];

export default function MealPlanner({
  mealPlan = {},
  recipes = [],
  onUpdatePlan,
  onAddWeeklyToGrocery
}) {
  const [activeDay, setActiveDay] = useState('Monday');
  const [selectedSlot, setSelectedSlot] = useState(null); // { day, type }
  const [customText, setCustomText] = useState('');

  const handleAssignRecipe = (day, mealType, recipeTitle) => {
    const updated = { ...mealPlan };
    if (!updated[day]) updated[day] = {};
    updated[day][mealType] = recipeTitle;
    onUpdatePlan(updated);
    setSelectedSlot(null);
    setCustomText('');
  };

  const handleClearSlot = (day, mealType) => {
    const updated = { ...mealPlan };
    if (updated[day]) {
      updated[day][mealType] = '';
      onUpdatePlan(updated);
    }
  };

  const handleAutoFill = () => {
    if (recipes.length === 0) return;
    const updated = {};
    DAYS.forEach((day, index) => {
      const breakfastRecipes = recipes.filter(r => r.category === 'Breakfast' || r.category === 'Quick Meals');
      const mainRecipes = recipes.filter(r => r.category === 'Main Course' || r.category === 'Pasta & Noodles' || r.category === 'Rice Dishes');

      const b = breakfastRecipes[index % breakfastRecipes.length] || recipes[0];
      const l = mainRecipes[(index * 2) % mainRecipes.length] || recipes[1 % recipes.length];
      const d = mainRecipes[(index * 2 + 1) % mainRecipes.length] || recipes[2 % recipes.length];

      updated[day] = {
        breakfast: b.title,
        lunch: l.title,
        dinner: d.title
      };
    });
    onUpdatePlan(updated);
  };

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-5 h-5 text-emerald-600" />
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Weekly Smart Meal Planner</h2>
          </div>
          <p className="text-sm text-slate-500">
            Organize your week from Monday to Sunday. Sync ingredients straight into your grocery checklist.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleAutoFill}
            className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-200 transition flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Auto-Fill AI Schedule
          </button>

          <button
            onClick={onAddWeeklyToGrocery}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
          >
            <ShoppingBag className="w-4 h-4" />
            Generate Weekly Grocery List
          </button>
        </div>
      </div>

      {/* Days Tabs (Mobile & Quick Filter) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {DAYS.map(day => {
          const hasMeals = mealPlan[day] && (mealPlan[day].breakfast || mealPlan[day].lunch || mealPlan[day].dinner);
          return (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                activeDay === day
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{day}</span>
              {hasMeals && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>}
            </button>
          );
        })}
      </div>

      {/* Day Schedule Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {MEAL_TYPES.map(mealType => {
          const dayPlan = mealPlan[activeDay] || {};
          const mealTitle = dayPlan[mealType];
          const matchedRecipe = recipes.find(r => r.title.toLowerCase() === (mealTitle || '').toLowerCase());

          return (
            <div
              key={mealType}
              className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:border-emerald-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    {mealType}
                  </span>
                  {mealTitle && (
                    <button
                      onClick={() => handleClearSlot(activeDay, mealType)}
                      className="p-1 text-slate-300 hover:text-rose-500 rounded-lg transition"
                      title="Clear slot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="py-6">
                  {mealTitle ? (
                    <div>
                      {matchedRecipe && matchedRecipe.image && (
                        <div className="h-32 w-full rounded-2xl overflow-hidden mb-3 bg-slate-100">
                          <img
                            src={matchedRecipe.image}
                            alt={mealTitle}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <h4 className="font-extrabold text-slate-900 text-base">{mealTitle}</h4>
                      {matchedRecipe && (
                        <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                            {matchedRecipe.calories} kcal
                          </span>
                          <span>•</span>
                          <span>{matchedRecipe.cookTime + matchedRecipe.prepTime} mins</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <p className="text-xs text-slate-400 font-medium">Nothing planned yet</p>
                      <button
                        onClick={() => setSelectedSlot({ day: activeDay, type: mealType })}
                        className="mt-3 px-3.5 py-1.5 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Plan {mealType}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {mealTitle && (
                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => setSelectedSlot({ day: activeDay, type: mealType })}
                    className="text-xs font-bold text-emerald-600 hover:text-emerald-700"
                  >
                    Change Recipe
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Select Recipe Modal / Slot Picker */}
      {selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-h-[85vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  Choose meal for {selectedSlot.day} {selectedSlot.type}
                </h3>
                <p className="text-xs text-slate-500">Select from your recipes or type a custom meal name</p>
              </div>
              <button
                onClick={() => setSelectedSlot(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {/* Custom Input */}
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex gap-2">
              <input
                type="text"
                placeholder="Or type custom dish (e.g. Oatmeal with Berries)..."
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <button
                onClick={() => {
                  if (customText.trim()) {
                    handleAssignRecipe(selectedSlot.day, selectedSlot.type, customText.trim());
                  }
                }}
                disabled={!customText.trim()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs rounded-xl transition"
              >
                Set
              </button>
            </div>

            {/* Recipe List */}
            <div className="p-4 overflow-y-auto space-y-2 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Available Recipes</p>
              {recipes.map(recipe => (
                <div
                  key={recipe.id}
                  onClick={() => handleAssignRecipe(selectedSlot.day, selectedSlot.type, recipe.title)}
                  className="p-3 rounded-2xl border border-slate-100 hover:border-emerald-300 hover:bg-emerald-50/40 cursor-pointer transition flex items-center gap-3"
                >
                  <img
                    src={recipe.image}
                    alt={recipe.title}
                    className="w-12 h-12 rounded-xl object-cover"
                  />
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-800 text-xs">{recipe.title}</h4>
                    <p className="text-[11px] text-slate-500">{recipe.cuisine} • {recipe.calories} kcal</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-600">Select</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
