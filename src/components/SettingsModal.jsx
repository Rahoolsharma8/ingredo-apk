import React, { useState } from 'react';
import { X, Key, Check, AlertCircle, Sparkles, RefreshCw } from 'lucide-react';

export default function SettingsModal({ isOpen, onClose, onResetDemoData }) {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('ingredo_gemini_key') || '');
  const [saved, setSaved] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem('ingredo_gemini_key', apiKey.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Key className="w-4 h-4" />
            </div>
            <h3 className="font-extrabold text-base">Application Settings</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Gemini API Key Form */}
          <form onSubmit={handleSave} className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Google Gemini API Key (Optional)
              </label>
              {saved && (
                <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Saved!
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              If provided, live Gemini 1.5/2.0 API will be used. If left empty, Ingredo AI's intelligent built-in culinary algorithm will work seamlessly offline!
            </p>

            <input
              type="password"
              placeholder="AIzaSy..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
            />

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition"
            >
              Save API Key
            </button>
          </form>

          {/* Reset Demo Data */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Reset Demo Project Data
            </h4>
            <p className="text-xs text-slate-500 mb-3">
              Reset your pantry, meal plans, and shopping list to initial university FYP presentation state.
            </p>
            <button
              onClick={() => {
                if (window.confirm('Reset all demo data back to default?')) {
                  onResetDemoData();
                  onClose();
                }
              }}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4 text-slate-500" />
              Reset All Demo Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
