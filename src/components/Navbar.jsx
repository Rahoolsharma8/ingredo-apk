import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Sparkles, 
  Store, 
  PlayCircle, 
  ChefHat, 
  Refrigerator, 
  Calendar, 
  ShoppingCart, 
  LogIn, 
  LogOut, 
  User, 
  Settings, 
  Menu,
  ShieldCheck
} from 'lucide-react';
import { IngredoLogo } from './IngredoLogo';

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  pantryCount, 
  expiringCount, 
  onOpenAuth, 
  onOpenSettings,
  onToggleSidebar,
  onToggleMobileSidebar,
  isSidebarCollapsed = false
}) {
  const { user, logout, isAuthenticated, loginAsDemo } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleToggle = onToggleMobileSidebar || onToggleSidebar;

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    if (profileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileOpen]);

  return (
    <header className="sticky top-0 z-30 bg-transparent transition-all select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16">
          
          {/* Left: Mobile Menu (Hamburger) Button (ONLY visible on small screens: md:hidden) */}
          <div className="flex items-center w-9 sm:w-10">
            <button
              onClick={handleToggle}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-white/80 active:scale-95 rounded-xl transition flex items-center justify-center focus:outline-none"
              title="Open Navigation Menu"
              aria-label="Toggle navigation menu"
            >
              <Menu size={22} className="stroke-[2.2]" />
            </button>
          </div>

          {/* Center: Minimalist Single-Line Brand Lockup (Hidden on desktop when sidebar is open) */}
          <div 
            className={`items-center gap-2 cursor-pointer select-none group ${isSidebarCollapsed ? 'flex' : 'flex md:hidden'}`} 
            onClick={() => setActiveTab('studio')}
            title="Ingredo AI"
          >
            <IngredoLogo size={26} className="group-hover:scale-105 transition-transform" />
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-black text-base tracking-tight text-slate-900 uppercase">Ingredo</span>
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 uppercase tracking-wider">AI</span>
            </div>
          </div>

          {/* Right: Sleek Circular Badge Dropdown Variant */}
          <div className="flex items-center gap-2 justify-end w-9 sm:w-10" ref={dropdownRef}>
            {isAuthenticated ? (
              <div className="relative">
                {/* Stylized Circular Avatar Letter Block */}
                <button
                  onClick={() => setProfileOpen(prev => !prev)}
                  className="w-9 h-9 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center font-black text-xs shadow-sm hover:shadow-md transition active:scale-95 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 ring-2 ring-white"
                  title={`Signed in as ${user?.name || user?.email || 'Chef'}`}
                >
                  {user?.name ? user.name.charAt(0).toUpperCase() : (user?.email ? user.email.charAt(0).toUpperCase() : 'C')}
                </button>

                {/* Exclusive Overlay Dropdown Menu State */}
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/80 py-2 z-50 animate-fadeIn">
                    <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                          {user?.name ? user.name.charAt(0).toUpperCase() : 'C'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate">{user?.name || 'Chef Account'}</p>
                          <p className="text-[11px] text-slate-500 truncate">{user?.email || 'verified@ingredo.ai'}</p>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                          <ShieldCheck size={12} className="text-emerald-600" />
                          {user?.role || 'Executive Chef'}
                        </span>
                      </div>
                    </div>

                    <div className="p-1.5 space-y-0.5">
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          setActiveTab('marketplace');
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-xl flex items-center gap-2 transition"
                      >
                        <Store className="w-4 h-4 text-slate-400" />
                        <span>Chef Marketplace & Gigs</span>
                      </button>

                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          onOpenSettings();
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-xl flex items-center gap-2 transition"
                      >
                        <Settings className="w-4 h-4 text-slate-400" />
                        <span>Account & API Settings</span>
                      </button>

                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl flex items-center gap-2 transition mt-1 border-t border-slate-100"
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* User profile and sign-in are handled at the bottom-left of the sidebar */
              <div className="w-9 sm:w-10" />
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
