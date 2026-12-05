import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { api } from './services/api';

import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import GeminiChatView from './components/GeminiChatView';
import ChefMarketplace from './components/ChefMarketplace';
import VideoMasterclasses from './components/VideoMasterclasses';
import AuthModal from './components/AuthModal';
import SubscriptionModal from './components/SubscriptionModal';
import PantryManager from './components/PantryManager';
import RecipeFinder from './components/RecipeFinder';
import RecipeDetailModal from './components/RecipeDetailModal';
import ActiveRecipeModal from './components/ActiveRecipeModal';
import CookingModeModal from './components/CookingModeModal';
import MealPlanner from './components/MealPlanner';
import GroceryList from './components/GroceryList';
import AiRecipeGeneratorModal from './components/AiRecipeGeneratorModal';
import SettingsModal from './components/SettingsModal';
import { SplashScreen, IngredoLogo } from './components/IngredoLogo';
import { CheckCircle2, AlertCircle, Lock, ChefHat, Utensils } from 'lucide-react';

const TAB_LABELS = {
  marketplace: 'ChefBazaar Marketplace',
  recipes: 'Recipes Catalog & Matcher',
  pantry: 'Smart Pantry Tracker',
  mealplan: '7-Day Meal Planner',
  grocery: 'Smart Grocery List',
  tutorials: 'Culinary Video Masterclasses'
};

const readStoredSessions = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('ingredo_chat_sessions') || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export default function App() {
  const { user, isAuthenticated, hasFullAccess } = useAuth();

  // App launch animation state
  const [isLaunching, setIsLaunching] = useState(true);

  // Layout sidebar collapsed state (Desktop) & open state (Mobile)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Navigation tab & Chat session states
  const [activeTab, setActiveTab] = useState('studio');
  const [recentChats, setRecentChats] = useState(readStoredSessions);
  const [activeChatId, setActiveChatId] = useState(() => 'chat_' + Date.now());
  const [activeChatMessages, setActiveChatMessages] = useState([]);

  // Data States
  const [pantry, setPantry] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [mealPlan, setMealPlan] = useState({});
  const [groceries, setGroceries] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [activeInteractiveRecipe, setActiveInteractiveRecipe] = useState(null);
  const [cookingRecipe, setCookingRecipe] = useState(null);

  // Subscription Paywall Modal State
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [lockedFeatureLabel, setLockedFeatureLabel] = useState('');
  const [pendingTabAfterSub, setPendingTabAfterSub] = useState(null);

  // Toast Notification
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const isChefRole = isAuthenticated && user?.role === 'chef';

  // Load saved chat sessions from backend if available
  useEffect(() => {
    if (!isAuthenticated) return;
    api.ai.getSessions?.().then(res => {
      if (res && Array.isArray(res.sessions) && res.sessions.length > 0) {
        setRecentChats(res.sessions);
        localStorage.setItem('ingredo_chat_sessions', JSON.stringify(res.sessions));
      }
    }).catch(() => {});
  }, [isAuthenticated]);

  const handleStartNewChat = () => {
    const newId = 'chat_' + Date.now();
    setActiveTab('studio');
    setActiveChatId(newId);
    setActiveChatMessages([]);
  };

  const handleSelectSavedChat = (chat) => {
    const latestStored = readStoredSessions().find(s => s.id === chat.id);
    const sourceSession = latestStored || chat;
    setActiveTab('studio');
    setActiveChatId(sourceSession.id);
    setActiveChatMessages(Array.isArray(sourceSession.messages) ? sourceSession.messages : []);
  };

  const handleDeleteSavedChat = async (chatId) => {
    setRecentChats(prev => {
      const next = prev.filter(c => c.id !== chatId);
      localStorage.setItem('ingredo_chat_sessions', JSON.stringify(next));
      return next;
    });
    if (activeChatId === chatId) {
      handleStartNewChat();
    }
    try {
      await api.ai.deleteSession?.(chatId);
    } catch {}
  };

  const handleSessionUpdate = useCallback((updatedSession, nextSessions) => {
    if (!updatedSession?.id) return;
    setActiveChatId(updatedSession.id);
    setRecentChats(prev => {
      const next = Array.isArray(nextSessions)
        ? nextSessions
        : [updatedSession, ...prev.filter(s => s.id !== updatedSession.id)].slice(0, 30);
      localStorage.setItem('ingredo_chat_sessions', JSON.stringify(next));
      return next;
    });
  }, []);

  // Enforce strict role access & free AI Chat fallback when 30-day free trial expires
  useEffect(() => {
    if (!isAuthenticated) return;

    if (!hasFullAccess && activeTab !== 'studio') {
      setActiveTab('studio');
      return;
    }

    if (isChefRole && activeTab !== 'studio' && activeTab !== 'marketplace') {
      setActiveTab(hasFullAccess ? 'marketplace' : 'studio');
    }
  }, [isChefRole, activeTab, hasFullAccess, isAuthenticated]);

  // Protected Tab Navigation (AI Chat 'studio' is ALWAYS free; other pages require 30-day trial or subscription)
  const handleTabChange = (tab) => {
    if (!isAuthenticated) {
      setIsAuthOpen(true);
      return;
    }

    if (user?.role === 'chef' && tab !== 'studio' && tab !== 'marketplace') {
      if (!hasFullAccess) {
        setLockedFeatureLabel(TAB_LABELS.marketplace);
        setPendingTabAfterSub('marketplace');
        setIsSubModalOpen(true);
        return;
      }
      setActiveTab('marketplace');
      return;
    }

    if (tab === 'studio') {
      setActiveTab('studio');
      return;
    }

    if (!hasFullAccess) {
      setLockedFeatureLabel(TAB_LABELS[tab] || 'Premium Feature');
      setPendingTabAfterSub(tab);
      setIsSubModalOpen(true);
      return;
    }

    setActiveTab(tab);
  };

  // Fetch authenticated user data
  const fetchData = async () => {
    if (!isAuthenticated) {
      setPantry([]);
      setRecipes([]);
      setFavorites([]);
      setMealPlan({});
      setGroceries([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const recipeRes = await api.recipes.getAll();
      const initialRecipes = recipeRes.recipes || [];

      const [pantryRes, mealRes, grocRes, favRes] = await Promise.all([
        api.pantry.getAll(),
        api.mealPlan.get(),
        api.grocery.getAll(),
        api.recipes.getFavorites()
      ]);

      const userPantry = pantryRes.pantry || [];
      setPantry(userPantry);
      setMealPlan(mealRes.mealPlan || {});
      setGroceries(grocRes.groceries || []);
      setFavorites(favRes.favoriteIds || []);

      if (userPantry.length > 0) {
        const matchRes = await api.recipes.match(userPantry);
        setRecipes(matchRes.results || initialRecipes);
      } else {
        setRecipes(initialRecipes);
      }
    } catch (err) {
      console.error('Failed to load application data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isAuthenticated]);

  const refreshRecipeMatches = async (newPantry) => {
    try {
      const matchRes = await api.recipes.match(newPantry);
      setRecipes(matchRes.results || recipes);
    } catch (err) {
      console.warn('Error refreshing matches:', err);
    }
  };

  const handleAddPantryItem = async (item) => {
    try {
      const res = await api.pantry.add(item);
      if (Array.isArray(res?.pantry)) {
        setPantry(res.pantry);
        refreshRecipeMatches(res.pantry);
        showToast(`Added ${item.name} to your pantry!`);
      } else {
        await fetchData();
        showToast(`Added ${item.name}!`);
      }
    } catch (err) {
      console.error('Pantry add failed:', err);
      showToast(err?.message || 'Failed to add item to pantry', 'error');
    }
  };

  const handleDeletePantryItem = async (id) => {
    try {
      const res = await api.pantry.delete(id);
      if (Array.isArray(res?.pantry)) {
        setPantry(res.pantry);
        refreshRecipeMatches(res.pantry);
        showToast('Item removed from pantry.');
      } else {
        await fetchData();
      }
    } catch (err) {
      console.error('Pantry delete failed:', err);
      showToast(err?.message || 'Failed to delete item', 'error');
    }
  };

  const handleUpdatePantryItem = async (id, updates) => {
    try {
      const res = await api.pantry.update(id, updates);
      if (Array.isArray(res?.pantry)) {
        setPantry(res.pantry);
      } else {
        await fetchData();
      }
    } catch (err) {
      console.error('Pantry update failed:', err);
      showToast(err?.message || 'Failed to update quantity', 'error');
    }
  };

  const handleToggleFavorite = async (recipeId) => {
    try {
      const res = await api.recipes.toggleFavorite(recipeId);
      setFavorites(res.favorites || []);
      showToast(res.isFavorite ? 'Recipe bookmarked!' : 'Removed from bookmarks');
    } catch (err) {
      showToast('Failed to toggle bookmark', 'error');
    }
  };

  const handleAddMissingToGrocery = async (missingList) => {
    try {
      const res = await api.grocery.batchAdd(missingList);
      setGroceries(res.groceries);
      showToast(`Added ${missingList.length} items to Grocery List!`);
    } catch (err) {
      showToast('Failed to add to grocery list', 'error');
    }
  };

  const handleAddGroceryItem = async (item) => {
    try {
      const res = await api.grocery.add(item);
      setGroceries(res.groceries);
      showToast(`Added ${item.name}!`);
    } catch (err) {
      showToast('Failed to add item', 'error');
    }
  };

  const handleToggleGroceryItem = async (id) => {
    try {
      const res = await api.grocery.toggle(id);
      setGroceries(res.groceries);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteGroceryItem = async (id) => {
    try {
      const res = await api.grocery.delete(id);
      setGroceries(res.groceries);
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearCheckedGrocery = async () => {
    try {
      const res = await api.grocery.clearChecked();
      setGroceries(res.groceries);
      showToast('Cleared purchased items!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateMealPlan = async (updatedPlan) => {
    setMealPlan(updatedPlan);
    try {
      await api.mealPlan.save(updatedPlan);
      showToast('Meal schedule saved!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddWeeklyToGrocery = () => {
    const allIngredients = [];
    Object.values(mealPlan).forEach(daySlots => {
      Object.values(daySlots).forEach(dishName => {
        if (dishName) {
          const rec = recipes.find(r => r.title.toLowerCase() === dishName.toLowerCase());
          if (rec && rec.ingredients) {
            allIngredients.push(...rec.ingredients);
          }
        }
      });
    });

    if (allIngredients.length === 0) {
      showToast('No meals scheduled yet. Add meals first!', 'error');
      return;
    }

    handleAddMissingToGrocery(allIngredients);
    handleTabChange('grocery');
  };

  const handleRecipeGenerated = (newRecipe) => {
    setRecipes(prev => [newRecipe, ...prev]);
    setSelectedRecipe(newRecipe);
    showToast(`Chef AI formulated "${newRecipe.title}"!`);
  };

  const expiringCount = pantry.filter(item => {
    if (!item.expiryDate) return false;
    const diff = new Date(item.expiryDate) - new Date();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days <= 3;
  }).length;

  if (!isAuthenticated) {
    return (
      <div className="w-screen h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
        {isLaunching && <SplashScreen onFinish={() => setIsLaunching(false)} />}

        <div className="max-w-md w-full bg-white rounded-3xl p-7 sm:p-9 shadow-2xl border border-slate-200/80 text-center space-y-6 animate-scaleUp">
          <div className="flex flex-col items-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shadow-sm">
              <IngredoLogo size={40} />
            </div>
            <div>
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-2xl font-black tracking-tight text-slate-900 uppercase">Ingredo</span>
                <span className="text-xs font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 uppercase">AI</span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Multilingual Smart Culinary Assistant & Chef Marketplace
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
              <Utensils className="w-5 h-5 text-emerald-600" />
              <h3 className="text-xs font-black text-slate-900">Home Cook</h3>
              <p className="text-[11px] text-slate-600 leading-snug">
                AI Recipes, Smart Pantry, Meal Planner & Hire Chefs
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1">
              <ChefHat className="w-5 h-5 text-amber-600" />
              <h3 className="text-xs font-black text-slate-900">Professional Chef</h3>
              <p className="text-[11px] text-slate-600 leading-snug">
                Publish Dish Gigs, Manage Orders & Live Customer Chat
              </p>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
            New accounts get their first 30 days completely FREE!
          </div>

          <button
            onClick={() => setIsAuthOpen(true)}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-2xl shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>Sign In or Create Account</span>
          </button>

          <p className="text-[11px] text-slate-400">
            Account registration is required to access Ingredo AI & Chef Studio.
          </p>
        </div>

        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onSuccess={(loggedInUser) => {
            setIsAuthOpen(false);
            showToast('Signed in successfully!');
            if (loggedInUser?.role === 'chef') {
              setActiveTab(loggedInUser?.access?.hasFullAccess !== false ? 'marketplace' : 'studio');
            } else {
              setActiveTab('studio');
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-slate-50 flex select-none font-['Plus_Jakarta_Sans',sans-serif]">
      {isLaunching && (
        <SplashScreen onFinish={() => setIsLaunching(false)} />
      )}

      {toast && (
        <div className="fixed top-20 right-6 z-50 animate-bounce">
          <div className={`px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold text-white border ${
            toast.type === 'error'
              ? 'bg-rose-600 border-rose-500'
              : 'bg-emerald-600 border-emerald-500'
          }`}>
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Single Left Sidebar with Recent Chats */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isOpen={isMobileSidebarOpen}
        setIsOpen={setIsMobileSidebarOpen}
        onNewChat={handleStartNewChat}
        recentChats={recentChats}
        activeChatId={activeChatId}
        onSelectChat={handleSelectSavedChat}
        onDeleteChat={handleDeleteSavedChat}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenSubscription={() => {
          setLockedFeatureLabel('');
          setIsSubModalOpen(true);
        }}
      />

      {/* Main View Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden transition-all duration-300">
        <Navbar
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          pantryCount={pantry.length}
          expiringCount={expiringCount}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
          isSidebarCollapsed={isSidebarCollapsed}
        />

        <main className={`flex-1 flex flex-col w-full min-h-0 ${activeTab === 'studio' ? 'overflow-hidden' : 'overflow-y-auto'}`}>
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] gap-3">
              <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs font-bold text-slate-500">Preparing Ingredo AI Multilingual Kitchen OS...</p>
            </div>
          ) : (
            <>
              {/* 1. Gemini Chat & Multimodal Vision View */}
              {activeTab === 'studio' && (
                <div className="flex-1 flex flex-col h-full min-h-0 relative overflow-hidden">
                  <GeminiChatView
                    activeSessionId={activeChatId}
                    initialMessages={activeChatMessages}
                    onSessionUpdate={handleSessionUpdate}
                    onNewChatRequest={(newId) => {
                      setActiveChatId(newId);
                      setActiveChatMessages([]);
                    }}
                    onStartCooking={(r) => setCookingRecipe(r)}
                    onAddToGrocery={handleAddMissingToGrocery}
                    pantry={pantry}
                  />
                </div>
              )}

              {/* 2. Chef Gig Marketplace / Chef Studio View */}
              {activeTab === 'marketplace' && hasFullAccess && (
                <ChefMarketplace onOpenAuth={() => setIsAuthOpen(true)} />
              )}

              {/* 3. Culinary Video Masterclasses View */}
              {activeTab === 'tutorials' && !isChefRole && hasFullAccess && (
                <VideoMasterclasses />
              )}

              {/* 4. Recipes Catalog & Matcher View */}
              {activeTab === 'recipes' && !isChefRole && hasFullAccess && (
                <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
                  <RecipeFinder
                    recipes={recipes}
                    pantry={pantry}
                    favorites={favorites}
                    onSelectRecipe={(r) => setSelectedRecipe(r)}
                    onToggleFavorite={handleToggleFavorite}
                    onAddMissingToGrocery={handleAddMissingToGrocery}
                    onOpenAiGenerator={() => setIsAiModalOpen(true)}
                    onStartCooking={(r) => setCookingRecipe(r)}
                  />
                </div>
              )}

              {/* 5. Smart Pantry & Fridge Tracker View */}
              {activeTab === 'pantry' && !isChefRole && hasFullAccess && (
                <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
                  <PantryManager
                    pantry={pantry}
                    onAddItem={handleAddPantryItem}
                    onDeleteItem={handleDeletePantryItem}
                    onUpdateItem={handleUpdatePantryItem}
                    onFindRecipesForPantry={() => {
                      handleTabChange('recipes');
                      refreshRecipeMatches(pantry);
                    }}
                  />
                </div>
              )}

              {/* 6. 7-Day Weekly Meal Planner View */}
              {activeTab === 'mealplan' && !isChefRole && hasFullAccess && (
                <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
                  <MealPlanner
                    mealPlan={mealPlan}
                    recipes={recipes}
                    onUpdatePlan={handleUpdateMealPlan}
                    onAddWeeklyToGrocery={handleAddWeeklyToGrocery}
                  />
                </div>
              )}

              {/* 7. Smart Grocery List View */}
              {activeTab === 'grocery' && !isChefRole && hasFullAccess && (
                <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
                  <GroceryList
                    groceries={groceries}
                    onAddItem={handleAddGroceryItem}
                    onToggleItem={handleToggleGroceryItem}
                    onDeleteItem={handleDeleteGroceryItem}
                    onClearChecked={handleClearCheckedGrocery}
                  />
                </div>
              )}
            </>
          )}
        </main>

        {activeTab !== 'studio' && (
          <footer className="bg-white border-t border-slate-200/80 py-4 text-center text-xs text-slate-500 shrink-0">
            <div className="max-w-7xl mx-auto px-4 flex items-center justify-center gap-2">
              <span className="font-extrabold text-slate-800">Ingredo AI</span>
              <span>• Multilingual Smart Culinary Assistant & Kitchen OS</span>
            </div>
          </footer>
        )}
      </div>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={() => {
          setIsAuthOpen(false);
          showToast('Account updated!');
        }}
      />

      <SubscriptionModal
        isOpen={isSubModalOpen}
        onClose={() => {
          setIsSubModalOpen(false);
          setPendingTabAfterSub(null);
        }}
        lockedFeatureName={lockedFeatureLabel}
        onSuccess={() => {
          showToast('Subscription activated! All pages unlocked.');
          if (pendingTabAfterSub) {
            setActiveTab(pendingTabAfterSub);
            setPendingTabAfterSub(null);
          }
        }}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onResetDemoData={() => {
          fetchData();
          showToast('Demo data reloaded!');
        }}
      />

      <AiRecipeGeneratorModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        pantry={pantry}
        onRecipeGenerated={handleRecipeGenerated}
      />

      <RecipeDetailModal
        recipe={selectedRecipe}
        pantry={pantry}
        isOpen={!!selectedRecipe}
        onClose={() => setSelectedRecipe(null)}
        onStartCooking={(r) => {
          setSelectedRecipe(null);
          setCookingRecipe(r);
        }}
        onAddMissingToGrocery={handleAddMissingToGrocery}
      />

      {activeInteractiveRecipe && (
        <ActiveRecipeModal
          recipe={activeInteractiveRecipe}
          isOpen={!!activeInteractiveRecipe}
          onClose={() => setActiveInteractiveRecipe(null)}
          onAddToGrocery={handleAddMissingToGrocery}
        />
      )}

      <CookingModeModal
        recipe={cookingRecipe}
        isOpen={!!cookingRecipe}
        onClose={() => setCookingRecipe(null)}
      />
    </div>
  );
}