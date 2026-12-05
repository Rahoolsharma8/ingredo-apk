import React, { useState, useRef, useEffect } from 'react';
import { ChefHat, X, Send, Sparkles, MessageSquare, Bot, User } from 'lucide-react';
import { api } from '../services/api';

const QUICK_PROMPTS = [
  'How to fix too salty gravy?',
  'Substitutes for buttermilk?',
  'How to keep chicken breast juicy?',
  'How to fix overly spicy curry?'
];

export default function ChefBotDrawer({ 
  isOpen = false, 
  onToggle = () => {}, 
  activeTab = 'recipes' 
}) {
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hello Chef! I am Chef Ingredo, your AI culinary assistant. Ask me anything about cooking techniques, ingredient substitutions, fixing dish mistakes, or flavor pairings!'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend) => {
    const message = textToSend || input;
    if (!message.trim() || loading) return;

    const userMsg = { role: 'user', text: message.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const apiKey = localStorage.getItem('ingredo_gemini_key') || '';
      const res = await api.ai.chat({ message: userMsg.text, apiKey });
      setMessages(prev => [...prev, { role: 'bot', text: res.reply }]);
    } catch (err) {
      console.warn('ChefBot network error, activating Autonomous Culinary Fallback:', err);
      // Autonomous Culinary Fallback Responses for Common Queries
      const q = (userMsg.text || '').toLowerCase();
      let fallbackText = '';
      if (q.includes('salty') || q.includes('namak')) {
        fallbackText = `💡 **How to fix overly salty gravy / curry**:
1. **Raw Potato Wedge**: Peel and add 2 thick raw potato wedges into the simmering curry for 10-12 minutes; they absorb excess sodium like a sponge, then discard before serving.
2. **Dairy Dilution**: Whisk in 2-3 tbsp heavy cream, fresh yogurt, or coconut milk to balance sodium with richness.
3. **Acid & Sweetness**: Add a squeeze of fresh lemon juice or 1/2 tsp sugar to neutralize sharp salt notes.`;
      } else if (q.includes('buttermilk')) {
        fallbackText = `🥛 **Buttermilk Substitute**: Combine 1 cup of whole milk with 1 tbsp of fresh lemon juice or white vinegar. Let it sit undisturbed for 5-10 minutes until slightly curdled and tangy!`;
      } else if (q.includes('chicken breast') || q.includes('juicy')) {
        fallbackText = `🍗 **Keeping Chicken Breast Juicy**:
1. **Brief Brine**: Soak in salted lukewarm water for 15 minutes before cooking.
2. **High-Heat Sear & Rest**: Sear 3-4 mins per side on medium-high; do not overcook past 165°F (74°C).
3. **Rest 5 Minutes**: Always rest covered with foil so muscle fibers reabsorb natural juices!`;
      } else if (q.includes('spicy') || q.includes('mirch')) {
        fallbackText = `🌶️ **Fixing Overly Spicy Curry**:
1. **Dairy**: Stir in full-fat Greek yogurt, malai, or heavy cream to bind capsaicin.
2. **Sweet & Fat**: Add 1 tsp honey or butter to coat the palate.
3. **Tomato / Broth**: Increase the bulk with crushed peeled tomatoes or unsalted broth.`;
      } else {
        fallbackText = `Chef Ingredo here! For the best culinary experience, ask about recipe variations, knife cutting styles, cooking times, or ingredient replacements.`;
      }

      setMessages(prev => [
        ...prev,
        { role: 'bot', text: fallbackText }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Do NOT render floating button when user is already in the full AI Studio chat view
  const shouldShowFloatingBtn = !isOpen && activeTab !== 'studio';

  return (
    <>
      {/* Slide-in Drawer with Non-Overlapping Viewport Docking */}
      {isOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-fadeIn">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm leading-tight">Chef Ingredo AI</h3>
                <p className="text-[11px] text-emerald-100 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
                  Culinary Co-Pilot Active
                </p>
              </div>
            </div>
            <button
              onClick={() => onToggle(false)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
              title="Close Drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Prompts */}
          <div className="p-3 bg-slate-50 border-b border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase mb-1.5">Quick Culinary Inquiries</p>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {QUICK_PROMPTS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(q)}
                  disabled={loading}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-emerald-300 text-[11px] font-medium text-slate-700 whitespace-nowrap transition shrink-0"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Messages History */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'bot' && (
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                    <ChefHat className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-tr-none font-medium'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-xs whitespace-pre-line'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2 items-center text-xs text-slate-400 pl-9">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-bounce"></span>
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.2s]"></span>
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.4s]"></span>
                <span className="text-[11px] font-semibold text-emerald-600">Chef is thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask Chef Ingredo a culinary question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl shadow-md transition"
              title="Send Inquiry"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
