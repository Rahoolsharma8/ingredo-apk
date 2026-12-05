import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Refrigerator,
  Calendar,
  ShoppingCart,
  Store,
  PlayCircle,
  Plus,
  PanelLeftClose,
  PanelLeft,
  LogOut,
  ChefHat,
  User,
  X,
  Crown,
  Sparkles,
  ChevronUp,
  Trash2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { IngredoLogo } from './IngredoLogo';

export default function Sidebar({
  activeTab,
  setActiveTab,
  isCollapsed,
  setIsCollapsed,
  onNewChat,
  onOpenAuth,
  onOpenSettings,
  onOpenSubscription,
  isOpen: controlledIsOpen,
  setIsOpen: controlledSetIsOpen,
  recentChats = [],
  activeChatId = null,
  onSelectChat,
  onDeleteChat
}) {
  const { user, logout, isAuthenticated, hasFullAccess } = useAuth();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = controlledSetIsOpen || setInternalIsOpen;

  useEffect(() => {
    function handleClickOutside(e) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setIsAccountMenuOpen(false);
      }
    }
    if (isAccountMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isAccountMenuOpen]);

  const isChef = isAuthenticated && user?.role === 'chef';

  const accessInfo = user?.access || {};
  const hasPaidSub = Boolean(accessInfo.hasPaidActive && user?.subscription);
  const hasFreeTrial = Boolean(accessInfo.hasFreeTrialActive);
  const daysLeft = accessInfo.daysRemaining || 0;

  const currentPlanLabel = hasPaidSub
    ? user.subscription.planName
    : hasFreeTrial
    ? `Free Month (${daysLeft}d left)`
    : 'Free Tier (AI Chat)';

  const currentPlanBadgeStyle = hasPaidSub
    ? 'bg-gradient-to-r from-amber-100 to-emerald-100 text-emerald-900 border-emerald-300'
    : hasFreeTrial
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : 'bg-slate-100 text-slate-600 border-slate-200';

  const allNavItems = [
    { id: 'studio', label: 'AI Assistant & Vision', icon: MessageSquare, badge: 'AI' },
    { id: 'recipes', label: 'Recipe Library', icon: ChefHat },
    { id: 'pantry', label: 'Smart Pantry', icon: Refrigerator },
    { id: 'mealplan', label: 'Meal Planner', icon: Calendar },
    { id: 'grocery', label: 'Grocery List', icon: ShoppingCart },
    { id: 'marketplace', label: 'Chef Marketplace', icon: Store, badge: 'Gigs' },
    { id: 'tutorials', label: 'Video Masterclasses', icon: PlayCircle, badge: '22' }
  ];

  const chefNavItems = [
    { id: 'studio', label: 'AI Assistant & Vision', icon: MessageSquare, badge: 'AI' },
    { id: 'marketplace', label: 'My Chef Studio & Gigs', icon: Store, badge: 'Studio' }
  ];

  const navItems = isChef ? chefNavItems : allNavItems;

  const handleNavClick = (id) => {
    setActiveTab(id);
    setIsOpen(false);
  };

  const handleNewChatClick = () => {
    onNewChat();
    setIsOpen(false);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-xs transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`bg-white border-r border-slate-200/90 flex flex-col justify-between py-4 select-none z-50 flex-shrink-0 fixed inset-y-0 left-0 w-64 transform ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          isCollapsed ? 'md:w-16 lg:w-20' : 'md:w-64'
        }`}
      >
        <div className="flex flex-col gap-3 w-full px-2 sm:px-3 flex-1 min-h-0 overflow-hidden">
          {/* Brand Lockup */}
          <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between px-2'} w-full shrink-0`}>
            {isCollapsed ? (
              <button
                onClick={() => setIsCollapsed(false)}
                className="p-2 hover:bg-slate-100 rounded-xl transition group hidden md:block"
                title="Expand Navigation Sidebar"
              >
                <IngredoLogo size={32} className="group-hover:scale-105 transition-transform" />
              </button>
            ) : (
              <div className="flex items-center justify-between w-full">
                <div
                  onClick={handleNewChatClick}
                  className="cursor-pointer flex items-center gap-2"
                  title="Ingredo AI - Autonomous Culinary OS"
                >
                  <IngredoLogo size={28} />
                  <div className="flex items-center font-black tracking-tight text-slate-900 text-base uppercase">
                    <span>IN</span>
                    <span>GREDO</span>
                    <span className="ml-1 text-emerald-600 text-xs px-1.5 py-0.5 bg-emerald-50 rounded border border-emerald-200">AI</span>
                  </div>
                </div>

                <button
                  onClick={() => setIsOpen(false)}
                  className="md:hidden p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition"
                  title="Close Navigation"
                >
                  <X size={20} />
                </button>

                <button
                  onClick={() => setIsCollapsed(true)}
                  className="hidden md:block p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition"
                  title="Collapse Sidebar"
                >
                  <PanelLeftClose size={18} />
                </button>
              </div>
            )}
          </div>

          {/* New AI Chat Button */}
          <button
            onClick={handleNewChatClick}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-2xl transition-all shadow-sm active:scale-95 shrink-0 cursor-pointer ${
              isCollapsed
                ? 'w-11 h-11 mx-auto bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
                : 'w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3 shadow-emerald-500/20'
            }`}
            title="Start New Culinary AI Chat"
          >
            <Plus size={isCollapsed ? 20 : 16} className="stroke-[2.5]" />
            {!isCollapsed && <span>New AI Chat</span>}
          </button>

          <div className="w-full h-[1px] bg-slate-200/70 my-0.5 shrink-0"></div>

          {/* Role Badge when expanded */}
          {!isCollapsed && isAuthenticated && (
            <div className="px-2 shrink-0">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider ${
                isChef
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                <ChefHat size={12} />
                {isChef ? 'Professional Chef Mode' : 'Home Cook Account'}
              </span>
            </div>
          )}

          {/* Unified Navigation List */}
          <nav className="flex flex-col gap-1 w-full shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`relative flex items-center gap-3 rounded-2xl transition-all cursor-pointer ${
                    isCollapsed
                      ? 'w-11 h-11 mx-auto justify-center'
                      : 'w-full px-3.5 py-2 text-left'
                  } ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/80 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 font-medium'
                  }`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon size={17} className={`shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />

                  {!isCollapsed && (
                    <div className="flex-1 flex items-center justify-between min-w-0">
                      <span className="text-xs truncate">{item.label}</span>
                      {item.badge && (
                        <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-md ${
                          isActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}

                  {isActive && isCollapsed && (
                    <span className="absolute left-0 w-1 h-5 bg-emerald-600 rounded-r-full"></span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Recent Chats Inside Same Sidebar (Gemini Style) */}
          {!isCollapsed && isAuthenticated && (
            <div className="mt-2 pt-3 border-t border-slate-200/80 flex-1 min-h-0 flex flex-col">
              <div className="px-2.5 mb-1.5 flex items-center justify-between shrink-0">
                <span className="text-[11px] font-bold text-slate-400">Recent</span>
                <span className="text-[10px] font-semibold text-slate-400">{recentChats.length}</span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
                {recentChats.length === 0 ? (
                  <p className="px-2.5 py-1.5 text-[11px] text-slate-400 leading-snug">
                    Send a message in chat to save it here.
                  </p>
                ) : (
                  recentChats.map((chat) => {
                    const isSelected = activeTab === 'studio' && chat.id === activeChatId;
                    return (
                      <div
                        key={chat.id}
                        onClick={() => {
                          onSelectChat?.(chat);
                          setIsOpen(false);
                        }}
                        className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer transition ${
                          isSelected
                            ? 'bg-slate-200/85 text-slate-900 font-semibold'
                            : 'text-slate-700 hover:bg-slate-100 font-normal'
                        }`}
                        title={chat.title}
                      >
                        <span className="truncate flex-1">{chat.title || 'New chat'}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChat?.(chat.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-rose-600 transition cursor-pointer shrink-0"
                          title="Delete chat"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Profile / User Status + Google-Style Popover Card */}
        <div className="flex flex-col gap-2 w-full px-2 sm:px-3 relative shrink-0 pt-2" ref={accountMenuRef}>
          {isCollapsed && (
            <button
              onClick={() => setIsCollapsed(false)}
              className="w-11 h-11 mx-auto text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-2xl transition hidden md:flex items-center justify-center"
              title="Expand Sidebar"
            >
              <PanelLeft size={18} />
            </button>
          )}

          {isAuthenticated && isAccountMenuOpen && (
            <div className="absolute bottom-16 left-2 sm:left-3 w-72 bg-slate-100/95 backdrop-blur-md rounded-3xl p-3 shadow-2xl border border-slate-200/90 z-50 space-y-2 animate-scaleUp">
              <div className="flex items-center justify-between px-2 pt-0.5">
                <span className="text-[11px] font-bold text-slate-500 truncate">
                  {user?.email}
                </span>
                <button
                  onClick={() => setIsAccountMenuOpen(false)}
                  className="p-1.5 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer"
                  title="Close Account Menu"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-200/70 flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full text-white flex items-center justify-center font-black text-lg shrink-0 ring-2 ring-offset-2 ${
                  isChef ? 'bg-amber-600 ring-amber-400' : 'bg-emerald-600 ring-emerald-400'
                }`}>
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'R'}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-slate-900 truncate">
                    {user?.name || 'Member'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {isChef ? 'Professional Chef' : 'Home Cook'}
                  </p>
                  <span className={`inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${currentPlanBadgeStyle}`}>
                    <Sparkles size={10} />
                    {currentPlanLabel}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  setIsOpen(false);
                  if (onOpenSubscription) onOpenSubscription();
                }}
                className="w-full bg-white hover:bg-emerald-50 text-slate-800 hover:text-emerald-800 rounded-2xl px-4 py-3 shadow-xs border border-slate-200/70 flex items-center justify-between transition cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition">
                    <Crown size={15} />
                  </div>
                  <div className="text-left">
                    <span className="block text-xs font-extrabold">
                      {hasPaidSub ? 'Manage / Extend Plan' : 'Upgrade Plan'}
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      Rs. 500/mo • Rs. 2,000/6mo • Rs. 3,500/yr
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                  Plans
                </span>
              </button>

              <button
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  logout();
                }}
                className="w-full bg-white hover:bg-rose-50 text-slate-800 hover:text-rose-700 rounded-2xl px-4 py-3 shadow-xs border border-slate-200/70 flex items-center gap-3 transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center">
                  <LogOut size={15} />
                </div>
                <span className="text-xs font-extrabold">Sign out</span>
              </button>

              <div className="text-center text-[10px] text-slate-400 pt-0.5">
                Ingredo AI • {hasFullAccess ? 'Full Access Active' : 'Free AI Chat Tier'}
              </div>
            </div>
          )}

          {isAuthenticated ? (
            <div className={`flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200/80 transition ${
              isCollapsed ? 'p-1.5 justify-center' : 'px-2.5 py-2 justify-between'
            }`}>
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-xl hover:bg-slate-200/50 p-0.5 transition cursor-pointer"
                title="Click to view Plan & Upgrade options"
              >
                <div className={`w-8 h-8 rounded-xl text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-xs ${
                  isChef ? 'bg-amber-600' : 'bg-emerald-600'
                }`}>
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'R'}
                </div>
                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {user?.name || 'Member'}
                      </p>
                      <ChevronUp size={12} className={`text-slate-400 transition-transform ${isAccountMenuOpen ? 'rotate-180' : ''}`} />
                    </div>
                    <p className="text-[10px] text-emerald-600 font-semibold truncate flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      {hasPaidSub ? user.subscription.planName : isChef ? 'Verified Chef' : 'Home Cook'}
                    </p>
                  </div>
                )}
              </button>

              {!isCollapsed && (
                <button
                  type="button"
                  onClick={logout}
                  className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition shrink-0 cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={() => {
                onOpenAuth();
                setIsOpen(false);
              }}
              className={`flex items-center gap-2.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 border border-slate-200/80 text-slate-700 transition group ${
                isCollapsed ? 'w-11 h-11 mx-auto justify-center' : 'w-full px-3 py-2 text-left'
              }`}
              title="Sign In / Register Account"
            >
              <div className="w-7 h-7 rounded-xl bg-slate-200 group-hover:bg-emerald-100 group-hover:text-emerald-700 flex items-center justify-center text-slate-600 transition shrink-0">
                <User size={14} />
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 truncate">Guest User</p>
                  <p className="text-[10px] text-emerald-600 font-semibold truncate">Click to Sign In</p>
                </div>
              )}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}