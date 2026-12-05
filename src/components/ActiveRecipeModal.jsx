import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Share2, 
  Check, 
  Clock, 
  Flame, 
  Utensils, 
  ChefHat, 
  Sparkles, 
  CheckCircle2, 
  Copy, 
  ShieldCheck 
} from 'lucide-react';

export default function ActiveRecipeModal({ recipe, isOpen, onClose, onAddToGrocery }) {
  if (!isOpen || !recipe) return null;

  const [checkedIngredients, setCheckedIngredients] = useState({});
  const [completedSteps, setCompletedSteps] = useState({});
  const [copied, setCopied] = useState(false);

  // Normalize recipe properties
  const title = recipe.dishName || recipe.title || 'Master Chef Recipe';
  const description = recipe.description || recipe.romanUrduSummary || 'Handcrafted culinary recipe with step-by-step guidance.';
  const prepTime = recipe.prepTime || '10 mins';
  const cookTime = recipe.cookTime || '20 mins';
  const servings = recipe.servings || 4;
  const calories = recipe.calories || 380;
  const cuisine = recipe.cuisine || 'Continental / Fusion';
  const chefProTip = recipe.chefProTip || recipe.tip || 'Maintain gentle heat and allow flavors to marry before final seasoning.';
  const image = recipe.generatedDishImage || recipe.image || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80';

  // Normalize ingredients array
  const rawIngredients = recipe.ingredients || [];
  const ingredients = rawIngredients.map((ing, idx) => {
    if (typeof ing === 'string') return ing;
    return `${ing.amount || ''} ${ing.unit || ''} ${ing.name || ''}`.trim() + (ing.substitute ? ` (Sub: ${ing.substitute})` : '');
  });

  // Normalize instructions array
  const rawInstructions = recipe.instructions || [];
  const instructions = rawInstructions.map((inst, idx) => {
    if (typeof inst === 'string') {
      return { step: idx + 1, text: inst, time: null, heat: null };
    }
    return {
      step: inst.step || idx + 1,
      text: inst.text || inst.step || '',
      time: inst.time ? (typeof inst.time === 'number' ? `${inst.time} mins` : inst.time) : (inst.timer ? `${inst.timer} mins` : null),
      heat: inst.heat || (inst.tip ? 'Medium' : null),
      tip: inst.tip || null
    };
  });

  const toggleIngredient = (idx) => {
    setCheckedIngredients(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleStep = (idx) => {
    setCompletedSteps(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleShare = () => {
    const shareText = `${title}\n\nPrep: ${prepTime} | Cook: ${cookTime}\n\nIngredients:\n${ingredients.join('\n')}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 w-full max-w-3xl max-h-[92vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
        
        {/* Header Bar */}
        <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                {cuisine}
              </span>
              <span className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
                <ChefHat size={12} className="text-emerald-600" /> Executive Chef Guide
              </span>
            </div>
            <h3 className="text-lg sm:text-2xl font-black text-slate-900 mt-1 leading-snug">{title}</h3>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button 
              onClick={handlePrint} 
              className="p-2.5 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors" 
              title="Print Recipe"
            >
              <Printer size={18} />
            </button>
            <button 
              onClick={handleShare} 
              className="p-2.5 text-slate-500 hover:text-emerald-600 rounded-xl hover:bg-slate-100 transition-colors relative" 
              title="Share / Copy Recipe"
            >
              {copied ? <Check size={18} className="text-emerald-600" /> : <Share2 size={18} />}
              {copied && (
                <span className="absolute -bottom-7 right-0 text-[10px] font-bold bg-slate-900 text-white px-2 py-0.5 rounded shadow whitespace-nowrap">
                  Copied!
                </span>
              )}
            </button>
            <button 
              onClick={onClose} 
              className="p-2.5 text-slate-400 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 bg-white">
          
          {/* Cover Image & Quick Stats */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
            <img 
              src={image} 
              alt={title} 
              className="w-full h-52 sm:h-64 object-cover"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-4">
              <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-white text-xs font-semibold">
                <span className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                  <Clock size={12} className="text-emerald-400" /> Prep: {prepTime}
                </span>
                <span className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                  <Flame size={12} className="text-amber-400" /> Cook: {cookTime}
                </span>
                <span className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                  <Utensils size={12} className="text-emerald-400" /> Servings: {servings}
                </span>
                {calories && (
                  <span className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                    <Sparkles size={12} className="text-amber-400" /> {calories} kcal
                  </span>
                )}
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
            {description}
          </p>

          {/* Ingredients Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Utensils size={14} className="text-emerald-600" /> Ingredients Checklist ({ingredients.length})
              </h4>
              <span className="text-[11px] text-slate-400 font-medium">Click to check off prepped items</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ingredients.map((ing, iIdx) => (
                <label 
                  key={iIdx} 
                  className={`flex items-start gap-3 p-3 rounded-2xl border transition-all cursor-pointer select-none ${
                    checkedIngredients[iIdx] 
                      ? 'bg-slate-50/80 border-slate-200 text-slate-400' 
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-emerald-500/50 hover:bg-emerald-50/20'
                  }`}
                >
                  <input 
                    type="checkbox"
                    checked={!!checkedIngredients[iIdx]}
                    onChange={() => toggleIngredient(iIdx)}
                    className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 bg-white w-4 h-4"
                  />
                  <span className={`text-xs font-medium leading-tight ${checkedIngredients[iIdx] ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    {ing}
                  </span>
                </label>
              ))}
            </div>

            {onAddToGrocery && (
              <button
                onClick={() => {
                  onAddToGrocery(rawIngredients);
                  onClose();
                }}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1.5 mt-2 transition-colors"
              >
                <Sparkles size={14} /> Add missing ingredients to Smart Grocery List
              </button>
            )}
          </div>

          {/* Instructions Step-by-Step */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Flame size={14} className="text-amber-600" /> Interactive Step-by-Step Guide
              </h4>
              <span className="text-[11px] text-slate-400 font-medium">Click step to mark completed</span>
            </div>

            <div className="space-y-3">
              {instructions.map((inst, sIdx) => {
                const isDone = !!completedSteps[sIdx];
                return (
                  <div 
                    key={sIdx}
                    onClick={() => toggleStep(sIdx)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                      isDone 
                        ? 'bg-slate-100/90 border-slate-200 text-slate-400' 
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-emerald-500/50 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-extrabold px-2 py-0.5 rounded-md ${
                          isDone ? 'bg-slate-200 text-slate-500' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          Step {inst.step || sIdx + 1}
                        </span>
                        {isDone && (
                          <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                            <CheckCircle2 size={12} /> Done
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-500 font-semibold">
                        {inst.time && (
                          <span className="flex items-center gap-1 text-emerald-700 bg-white border border-emerald-200 px-2 py-0.5 rounded-md shadow-xs">
                            <Clock size={10} /> {inst.time}
                          </span>
                        )}
                        {inst.heat && (
                          <span className="flex items-center gap-1 text-amber-700 bg-white border border-amber-200 px-2 py-0.5 rounded-md shadow-xs">
                            <Flame size={10} className="text-amber-600" /> {inst.heat}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className={`text-xs sm:text-sm leading-relaxed mt-2 ${isDone ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}`}>
                      {inst.text}
                    </p>

                    {inst.tip && !isDone && (
                      <div className="mt-2.5 p-2.5 bg-amber-50/70 border border-amber-200/60 rounded-xl text-[11px] text-amber-900 font-medium flex items-center gap-2">
                        <Sparkles size={12} className="text-amber-600 shrink-0" />
                        <span><strong>Pro Tip:</strong> {inst.tip}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Master Chef Pro Tip */}
          {chefProTip && (
            <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl flex items-start gap-3 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                <ChefHat size={16} />
              </div>
              <div className="space-y-1">
                <h5 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">Executive Chef's Golden Rule</h5>
                <p className="text-xs text-emerald-800 leading-relaxed font-medium">
                  {chefProTip}
                </p>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <span>Progress:</span>
            <span className="font-bold text-emerald-700">
              {Object.values(completedSteps).filter(Boolean).length} / {instructions.length} Steps
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            Done Cooking
          </button>
        </div>

      </div>
    </div>
  );
}
