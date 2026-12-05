import React from 'react';

/**
 * Modern Full-Screen Chat Layout Component
 * Modeled after ChatGPT & Gemini conversational interfaces.
 * 
 * Features:
 * 1. Full Screen Locking: 100% viewport width & height (h-screen w-screen overflow-hidden) preventing body scrolling.
 * 2. Sticky Sidebar: Completely static, fixed 100% height, flex-shrink-0 (never scrolls with chat).
 * 3. Independent Scroll Area: Only the chat message history container scrolls vertically (overflow-y-auto min-h-0).
 * 4. Sticky Bottom Chat Bar: Fixed at the bottom center of the viewport, always visible above the fold.
 */
export default function DashboardLayout({
  sidebar,
  header,
  children,
  inputBar
}) {
  return (
    // 1. DYNAMIC FULL SCREEN ROOT CONTAINER
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-800">
      
      {/* 2. STICKY STATIC SIDEBAR */}
      <aside className="w-64 h-full flex-shrink-0 bg-white border-r border-slate-200/90 flex flex-col justify-between z-30 overflow-y-auto">
        {sidebar || (
          <div className="p-5 flex flex-col h-full justify-between">
            <div>
              <div className="font-black text-slate-900 tracking-wider text-base uppercase mb-6 flex items-center gap-2">
                <span>INGREDO AI</span>
              </div>
              <nav className="space-y-1 text-sm font-semibold text-slate-600">
                <div className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-900 font-bold">New Chat</div>
                <div className="px-3.5 py-2 rounded-xl hover:bg-slate-50 transition cursor-pointer">Recipe Library</div>
                <div className="px-3.5 py-2 rounded-xl hover:bg-slate-50 transition cursor-pointer">Smart Pantry</div>
                <div className="px-3.5 py-2 rounded-xl hover:bg-slate-50 transition cursor-pointer">Meal Planner</div>
              </nav>
            </div>
            <div className="pt-4 border-t border-slate-100 text-[11px] font-semibold text-slate-400">
              Ingredo AI Studio
            </div>
          </div>
        )}
      </aside>

      {/* MAIN VIEWPORT COLUMN */}
      <div className="flex-1 h-full flex flex-col min-w-0 overflow-hidden relative">
        
        {/* Optional Sticky Header Bar */}
        {header && (
          <header className="flex-shrink-0 z-10 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
            {header}
          </header>
        )}

        {/* 4. INDEPENDENT SCROLLABLE CHAT AREA */}
        <main className="flex-1 overflow-y-auto w-full min-h-0 scroll-smooth">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
            {children}
          </div>
        </main>

        {/* 3. STICKY BOTTOM CHAT BAR CONTAINER */}
        <footer className="flex-shrink-0 w-full z-20 pb-4 pt-2 px-4 bg-gradient-to-t from-slate-50 via-slate-50/95 to-transparent">
          <div className="max-w-4xl mx-auto w-full">
            {inputBar || (
              <div className="flex items-center gap-2 bg-white border border-slate-200/90 rounded-full px-4 py-2.5 shadow-lg shadow-slate-200/60">
                <input
                  type="text"
                  placeholder="Ask any recipe, ingredient substitute, or nutrition question..."
                  className="flex-1 bg-transparent border-none text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none px-1"
                />
                <button className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold transition shadow-sm">
                  Send
                </button>
              </div>
            )}
          </div>
        </footer>

      </div>

    </div>
  );
}
