import React, { useState } from 'react';
import { Sparkles, Clock, Flame, Users, Heart, Plus, Search, Filter, Check, ShoppingBag, ArrowRight } from 'lucide-react';

const CUISINES = ['All', 'Pakistani / Desi', 'Italian / Continental', 'Asian / Chinese', 'Mediterranean / Healthy', 'Continental / Breakfast'];
const DIETS = ['All', 'Halal', 'Vegetarian', 'Vegan', 'Keto', 'High Protein', 'Gluten Free'];

export default function RecipeFinder({
  recipes = [],
  pantry = [],
  favorites = [],
  onSelectRecipe,
  onToggleFavorite,
  onAddMissingToGrocery,
  onOpenAiGenerator,
  onStartCooking
}) {
  const [search, setSearch] = useState('');
  const [selectedCuisine, setSelectedCuisine] = useState('All');
  const [selectedDiet, setSelectedDiet] = useState('All');
  const [sortBy, setSortBy] = useState('match'); // 'match', 'time', 'calories'

  const filteredRecipes = recipes.filter(recipe => {
    const matchesSearch =
      recipe.title.toLowerCase().includes(search.toLowerCase()) ||
      recipe.cuisine.toLowerCase().includes(search.toLowerCase()) ||
      recipe.ingredients.some(i => i.name.toLowerCase().includes(search.toLowerCase()));

    const matchesCuisine = selectedCuisine === 'All' || recipe.cuisine.includes(selectedCuisine);
    const matchesDiet = selectedDiet === 'All' || (recipe.tags && recipe.tags.includes(selectedDiet));

    return matchesSearch && matchesCuisine && matchesDiet;
  });

  // Sort
  const sortedRecipes = [...filteredRecipes].sort((a, b) => {
    if (sortBy === 'match') {
      return (b.matchPercentage || 0) - (a.matchPercentage || 0);
    } else if (sortBy === 'time') {
      return (a.cookTime + a.prepTime) - (b.cookTime + b.prepTime);
    } else if (sortBy === 'calories') {
      return a.calories - b.calories;
    }
    return 0;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner / Callout */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-slate-900 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-bold uppercase tracking-wider backdrop-blur-md mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            AI Pantry Matching Engine
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Cook restaurant-grade meals with what you already have.
          </h1>
          <p className="text-emerald-100 text-sm mt-2 leading-relaxed">
            Ingredo AI analyzes your <span className="font-bold underline decoration-emerald-400">{pantry.length} pantry items</span>, computes ingredient overlap, and tells you what to cook with 0 food waste!
          </p>
          <div className="mt-5 flex items-center gap-3 flex-wrap">
            <button
              onClick={onOpenAiGenerator}
              className="px-4 py-2.5 bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Generate Custom AI Recipe
            </button>
            <span className="text-xs text-emerald-200">
              Sorted by highest % pantry match
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search recipes, ingredients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {/* Cuisine Select */}
          <select
            value={selectedCuisine}
            onChange={(e) => setSelectedCuisine(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            {CUISINES.map(c => (
              <option key={c} value={c}>{c === 'All' ? 'All Cuisines' : c}</option>
            ))}
          </select>

          {/* Diet Select */}
          <select
            value={selectedDiet}
            onChange={(e) => setSelectedDiet(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            {DIETS.map(d => (
              <option key={d} value={d}>{d === 'All' ? 'All Diets' : d}</option>
            ))}
          </select>

          {/* Sort Select */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="match">Sort: Highest Match %</option>
            <option value="time">Sort: Fastest Cook Time</option>
            <option value="calories">Sort: Lowest Calories</option>
          </select>
        </div>
      </div>

      {/* Recipe Grid */}
      {sortedRecipes.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Sparkles className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <h3 className="font-bold text-slate-800 text-base">No recipes found</h3>
          <p className="text-xs text-slate-500 mt-1">Try adjusting your filters, or use the custom AI Recipe Generator!</p>
          <button
            onClick={onOpenAiGenerator}
            className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition"
          >
            Generate Custom Recipe
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedRecipes.map(recipe => {
            const isFav = favorites.includes(recipe.id);
            const matchPct = recipe.matchPercentage !== undefined ? recipe.matchPercentage : 0;
            const hasMissing = recipe.missingIngredients && recipe.missingIngredients.length > 0;

            return (
              <div
                key={recipe.id}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-300 transition-all duration-300 flex flex-col group"
              >
                {/* Image & Badges */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-100 cursor-pointer" onClick={() => onSelectRecipe(recipe)}>
                  <img
                    src={recipe.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'}
                    alt={recipe.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none"></div>

                  {/* Match Percentage Badge */}
                  <div className="absolute top-3 left-3">
                    <span className={`px-2.5 py-1 rounded-xl text-xs font-black tracking-wide shadow-md flex items-center gap-1 ${
                      matchPct >= 70
                        ? 'bg-emerald-500 text-white'
                        : matchPct >= 40
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-800/80 text-slate-200 backdrop-blur-md'
                    }`}>
                      <Sparkles className="w-3.5 h-3.5" />
                      {matchPct}% Match
                    </span>
                  </div>

                  {/* Favorite Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(recipe.id);
                    }}
                    className={`absolute top-3 right-3 p-2 rounded-xl backdrop-blur-md transition ${
                      isFav
                        ? 'bg-rose-500 text-white shadow-md'
                        : 'bg-black/30 hover:bg-black/50 text-white'
                    }`}
                    title="Bookmark recipe"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  {/* Cuisine chip at bottom of image */}
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-lg bg-black/50 backdrop-blur-md text-[11px] font-semibold text-white">
                      {recipe.cuisine}
                    </span>
                    {recipe.tags && recipe.tags.slice(0, 2).map((tag, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-lg bg-white/20 backdrop-blur-md text-[10px] font-medium text-white">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3
                      onClick={() => onSelectRecipe(recipe)}
                      className="font-extrabold text-slate-900 text-lg group-hover:text-emerald-700 cursor-pointer transition line-clamp-1"
                    >
                      {recipe.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {recipe.description}
                    </p>

                    {/* Quick Stats */}
                    <div className="mt-4 grid grid-cols-3 gap-2 py-2 px-3 bg-slate-50 rounded-2xl border border-slate-100 text-center text-xs">
                      <div>
                        <div className="flex items-center justify-center gap-1 text-slate-400">
                          <Clock className="w-3 h-3" />
                          <span className="text-[10px] uppercase font-bold">Time</span>
                        </div>
                        <p className="font-bold text-slate-800 mt-0.5">{recipe.cookTime + recipe.prepTime}m</p>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-1 text-slate-400">
                          <Flame className="w-3 h-3" />
                          <span className="text-[10px] uppercase font-bold">Calories</span>
                        </div>
                        <p className="font-bold text-slate-800 mt-0.5">{recipe.calories} kcal</p>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-1 text-slate-400">
                          <Users className="w-3 h-3" />
                          <span className="text-[10px] uppercase font-bold">Serves</span>
                        </div>
                        <p className="font-bold text-slate-800 mt-0.5">{recipe.servings}</p>
                      </div>
                    </div>

                    {/* Missing Ingredients Section */}
                    {hasMissing && (
                      <div className="mt-3 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-amber-800">
                            Missing {recipe.missingIngredients.length} item{recipe.missingIngredients.length > 1 ? 's' : ''}:
                          </span>
                          <button
                            onClick={() => onAddMissingToGrocery(recipe.missingIngredients)}
                            className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            + Add to Grocery List
                          </button>
                        </div>
                        <p className="text-[11px] text-amber-900/80 mt-1 truncate">
                          {recipe.missingIngredients.map(m => m.name).join(', ')}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => onSelectRecipe(recipe)}
                      className="text-xs font-bold text-slate-600 hover:text-slate-900 transition flex items-center gap-1"
                    >
                      View Recipe
                      <ArrowRight className="w-3 h-3" />
                    </button>

                    <button
                      onClick={() => onStartCooking(recipe)}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
                    >
                      <span>Cook Now</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
