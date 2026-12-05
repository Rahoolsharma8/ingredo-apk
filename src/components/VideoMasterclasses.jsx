import React, { useState } from 'react';
import { PlayCircle, Search, Sparkles, X, ExternalLink, Film, ChefHat, Eye } from 'lucide-react';

export const TUTORIALS_DATA = [
  { id: 1, title: "Authentic Degi Chicken Biryani", channel: "Kun Foods", category: "Pakistani", ytId: "3mC4Bv6Y1W0", thumbnail: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=600&q=80", duration: "18 mins" },
  { id: 2, title: "Creamy White Sauce Fettuccine Alfredo", channel: "Food Fusion", category: "Italian", ytId: "yH8R_Cofp1o", thumbnail: "https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=600&q=80", duration: "12 mins" },
  { id: 3, title: "Japanese Sushi & Maki Masterclass", channel: "Japanese Cooking 101", category: "Japanese", ytId: "joweUxPyae8", thumbnail: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&q=80", duration: "24 mins" },
  { id: 4, title: "Szechuan Kung Pao Chicken Wok Style", channel: "Chinese Cooking Demystified", category: "Chinese", ytId: "8A4_UAsS_rM", thumbnail: "https://images.unsplash.com/photo-1525755662778-989d0524087e?w=600&q=80", duration: "15 mins" },
  { id: 5, title: "Velvety Butter Chicken with Garlic Naan", channel: "Chef Ranveer Brar", category: "Indian", ytId: "a03U45jFxOI", thumbnail: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=80", duration: "22 mins" },
  { id: 6, title: "Classic French Beef Bourguignon Stew", channel: "French Cooking Academy", category: "French", ytId: "gGgS_1B9G80", thumbnail: "https://images.unsplash.com/photo-1534939561126-855b8675edd7?w=600&q=80", duration: "28 mins" },
  { id: 7, title: "Authentic Mexican Street Tacos & Salsa", channel: "Views on the road", category: "Mexican", ytId: "Z7F1H0eQ7rM", thumbnail: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=600&q=80", duration: "16 mins" },
  { id: 8, title: "Neapolitan Artisan Pizza Dough From Scratch", channel: "Vito Iacopelli", category: "Italian", ytId: "G-jPoROGHGE", thumbnail: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80", duration: "20 mins" },
  { id: 9, title: "Traditional Spanish Seafood Paella", channel: "Spain on a Fork", category: "Spanish", ytId: "8q4e9Qn4G8A", thumbnail: "https://images.unsplash.com/photo-1534080564583-6be75777b70a?w=600&q=80", duration: "25 mins" },
  { id: 10, title: "Fragrant Thai Green Chicken Curry", channel: "Hot Thai Kitchen", category: "Thai", ytId: "gE_w6Z7l0Xw", thumbnail: "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=80", duration: "19 mins" },
  { id: 11, title: "Turkish Adana Kebab & Charcoal Skewers", channel: "Refika's Kitchen", category: "Turkish", ytId: "vB8U4Z3Z6mQ", thumbnail: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80", duration: "17 mins" },
  { id: 12, title: "Ultimate Crispy Double Smash Burger", channel: "Sam the Cooking Guy", category: "American", ytId: "mZ_79rNqK4k", thumbnail: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80", duration: "14 mins" },
  { id: 13, title: "Traditional Vietnamese Beef Pho Soup", channel: "Helen's Recipes", category: "Vietnamese", ytId: "zV7E3bU6u5A", thumbnail: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600&q=80", duration: "26 mins" },
  { id: 14, title: "Middle Eastern Chicken Shawarma & Toum", channel: "Middle Eats", category: "Arabic", ytId: "K1R8T3xY0mY", thumbnail: "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=600&q=80", duration: "21 mins" },
  { id: 15, title: "Master Knife Skills: Julienne, Dice & Cuts", channel: "Gordon Ramsay", category: "Basics", ytId: "2aENQz9h6-U", thumbnail: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&q=80", duration: "11 mins" },
  { id: 16, title: "Golden Flaky French Butter Croissants", channel: "Joshua Weissman", category: "Bakery", ytId: "2nB1r1sH7mE", thumbnail: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80", duration: "23 mins" },
  { id: 17, title: "Hyderabadi Royal Mutton Dum Biryani", channel: "Village Food Secrets", category: "Pakistani", ytId: "6m7F0k3U2Lw", thumbnail: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80", duration: "30 mins" },
  { id: 18, title: "Korean Crispy Gochujang Fried Chicken", channel: "Maangchi", category: "Korean", ytId: "b8Tq3B8hZ9w", thumbnail: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&q=80", duration: "16 mins" },
  { id: 19, title: "Handmade Ricotta & Spinach Ravioli", channel: "Pasta Grannies", category: "Italian", ytId: "q5U6l3L7sVw", thumbnail: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=600&q=80", duration: "15 mins" },
  { id: 20, title: "Cantonese Dim Sum Dumplings & Bao", channel: "Souped Up Recipes", category: "Chinese", ytId: "jF4y3G2p0vA", thumbnail: "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=600&q=80", duration: "20 mins" },
  { id: 21, title: "Artisan Chocolate Molten Lava Cake", channel: "Preppy Kitchen", category: "Dessert", ytId: "kL0M1_4Z2xQ", thumbnail: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&q=80", duration: "13 mins" },
  { id: 22, title: "Slow-Smoked Texas BBQ Beef Brisket", channel: "BBQ Pit Boys", category: "BBQ", ytId: "zR7T8e1W2qM", thumbnail: "https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80", duration: "32 mins" }
];

export default function VideoMasterclasses() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVideo, setActiveVideo] = useState(null);

  const categories = ['All', 'Pakistani', 'Italian', 'Indian', 'Basics', 'Bakery', 'BBQ', 'Chinese', 'Japanese', 'Mexican', 'Dessert'];

  const filteredTutorials = TUTORIALS_DATA.filter(video => {
    const matchesCategory = activeCategory === 'All' || video.category.toLowerCase() === activeCategory.toLowerCase();
    const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          video.channel.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          video.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-white to-emerald-50/40 border border-slate-200 p-6 sm:p-8 rounded-3xl shadow-sm relative overflow-hidden">
        <div className="absolute right-[-20px] top-[-20px] w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100/70 border border-emerald-300/60 rounded-full text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-2">
              <Film size={12} className="text-emerald-700" /> Ingredo Culinary Academy
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <PlayCircle className="text-emerald-600 w-8 h-8" /> Culinary Video Masterclasses
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl font-medium">
              Curated high-definition cooking tutorials, knife skill workshops, and signature heritage recipes from world-renowned chefs.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative min-w-[260px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, chefs, styles..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-semibold text-slate-900 outline-none focus:border-emerald-500 shadow-sm"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 mt-6 no-scrollbar">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeCategory === cat
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Masterclasses */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTutorials.map(video => (
          <div 
            key={video.id} 
            className="bg-white border border-slate-200 hover:border-emerald-500/40 hover:shadow-lg rounded-3xl overflow-hidden shadow-sm flex flex-col transition-all group"
          >
            <div 
              className="relative aspect-video cursor-pointer overflow-hidden"
              onClick={() => setActiveVideo(video)}
            >
              <img 
                src={video.thumbnail} 
                alt={video.title} 
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80";
                }}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
              />
              <div className="absolute inset-0 bg-slate-900/30 group-hover:bg-slate-900/20 flex items-center justify-center transition-all">
                <div className="w-14 h-14 rounded-full bg-white/90 shadow-xl flex items-center justify-center text-emerald-600 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                  <PlayCircle size={32} />
                </div>
              </div>
              <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm text-[10px] font-bold text-white">
                {video.duration}
              </div>
            </div>

            <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    {video.category}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                    <ChefHat size={12} className="text-slate-400" /> {video.channel}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base mt-2 line-clamp-2 leading-snug">
                  {video.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button 
                  onClick={() => setActiveVideo(video)}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm"
                >
                  <PlayCircle size={14} /> Watch Inside App
                </button>
                <a 
                  href={`https://www.youtube.com/watch?v=${video.ytId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
                  title="Open on YouTube"
                >
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredTutorials.length === 0 && (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl p-8 space-y-3">
          <Film className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No masterclasses found</h3>
          <p className="text-xs text-slate-500">Try adjusting your search keywords or select another cuisine category.</p>
          <button
            onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
            className="px-4 py-2 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-xl hover:bg-emerald-100"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* In-App YouTube Player Modal */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  {activeVideo.category} Masterclass
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">{activeVideo.title}</h3>
                <p className="text-xs text-slate-500 font-medium">Instructor: {activeVideo.channel}</p>
              </div>
              <button
                onClick={() => setActiveVideo(null)}
                className="p-2 text-slate-400 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Responsive 16:9 YouTube Embed */}
            <div className="relative aspect-video bg-black w-full">
              <iframe
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${activeVideo.ytId}?autoplay=1`}
                title={activeVideo.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              ></iframe>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Enjoy learning professional kitchen techniques!</span>
              <a
                href={`https://www.youtube.com/watch?v=${activeVideo.ytId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
              >
                Open in YouTube <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
