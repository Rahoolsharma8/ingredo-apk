import React, { useState, useRef, useEffect } from 'react';
import {
  Image as ImageIcon,
  Mic,
  MicOff,
  Send,
  X,
  Camera,
  Sparkles,
  Clock,
  Flame,
  ChefHat,
  Play,
  Volume2,
  VolumeX,
  Copy,
  CheckCircle2,
  ShoppingCart,
  Utensils,
  BookOpen,
  Scissors,
  RotateCcw,
  AlertTriangle,
  ExternalLink,
  Brain,
  Trash2,
  Plus
} from 'lucide-react';
import { api } from '../services/api';
import { speechService, VOICE_STATES } from '../services/speechService';
import { IngredoLogo, IngredoFullLogo } from './IngredoLogo';
import ActiveRecipeModal from './ActiveRecipeModal';

const MAX_CLIENT_HISTORY = 20;

const withTimeout = (promise, ms = 20000) => {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Request timed out')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
};

const parseRecipeJson = (text) => {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (trimmed.includes('"recipeTitle"') && (trimmed.includes('"ingredientsList"') || trimmed.includes('"cookingGuideSteps"'))) {
    try {
      const clean = trimmed.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
      const obj = JSON.parse(clean);
      if (obj && obj.recipeTitle && (obj.ingredientsList || obj.cookingGuideSteps)) {
        return obj;
      }
    } catch {
      return null;
    }
  }
  return null;
};

const ROMAN_URDU_MARKERS = [
  'karein', 'karain', 'karo', 'daal', 'dal', 'bhunein', 'bhoonein', 'pakayein',
  'dhakkan', 'chawal', 'pyaz', 'pyaaz', 'aloo', 'dahi', 'mirch', 'namak',
  'pani', 'paani', 'aur', 'mein', 'me', 'ko', 'ka', 'ki', 'ke', 'hai', 'hain',
  'hoon', 'sath', 'saath', 'tak', 'flame', 'par', 'pe', 'se', 'aap', 'mujhe',
  'batao', 'samjhao', 'lazeez', 'zabardast', 'tarka', 'dum', 'haldi', 'zeera'
];

const detectRomanUrdu = (text = '') => {
  const words = String(text).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/);
  let hits = 0;
  for (const w of words) {
    if (ROMAN_URDU_MARKERS.includes(w)) hits++;
    if (hits >= 2) return true;
  }
  return false;
};

const cleanTextForSpeech = (rawText = '', isRomanUrdu = false) => {
  let cleaned = String(rawText)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`~>|]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, ' ')
    .replace(/&/g, ' and ')
    .replace(/\s+/g, ' ')
    .trim();

  if (isRomanUrdu) {
    const phoneticMap = [
      [/\bkarein\b/gi, 'karain'],
      [/\bbhunein\b/gi, 'bhoonain'],
      [/\bpakayein\b/gi, 'pakaayain'],
      [/\bdhakkan\b/gi, 'dhakkan'],
      [/\bpyaz\b/gi, 'piyaaz'],
      [/\bpyaaz\b/gi, 'piyaaz'],
      [/\bdahi\b/gi, 'dahee'],
      [/\bzeera\b/gi, 'zeeraa'],
      [/\bhaldi\b/gi, 'haldee'],
      [/\bchawal\b/gi, 'chaawal'],
      [/\bpani\b/gi, 'paanee'],
      [/\bpaani\b/gi, 'paanee'],
      [/\bsath\b/gi, 'saath'],
      [/\bmein\b/gi, 'main'],
      [/\bhain\b/gi, 'hain'],
      [/\bmins\b/gi, 'minutes'],
      [/\bmin\b/gi, 'minute'],
      [/\btbsp\b/gi, 'tablespoon'],
      [/\btsp\b/gi, 'teaspoon']
    ];
    for (const [pattern, replacement] of phoneticMap) {
      cleaned = cleaned.replace(pattern, replacement);
    }
  } else {
    cleaned = cleaned
      .replace(/\btbsp\b/gi, 'tablespoon')
      .replace(/\btsp\b/gi, 'teaspoon')
      .replace(/\bmins\b/gi, 'minutes');
  }

  return cleaned;
};

const pickBestVoice = (voices = [], isRomanUrdu = false) => {
  if (!voices.length) return null;

  if (isRomanUrdu) {
    const preferredOrder = [
      v => v.lang.toLowerCase() === 'ur-pk',
      v => v.lang.toLowerCase().startsWith('ur'),
      v => v.lang.toLowerCase() === 'hi-in' && /swara|google|natural|neural/i.test(v.name),
      v => v.lang.toLowerCase() === 'hi-in',
      v => v.lang.toLowerCase().startsWith('hi'),
      v => v.lang.toLowerCase() === 'en-in' && /neerja|prabhat|google|natural/i.test(v.name),
      v => v.lang.toLowerCase() === 'en-in'
    ];
    for (const matcher of preferredOrder) {
      const found = voices.find(matcher);
      if (found) return found;
    }
  }

  const englishOrder = [
    v => /natural|neural|aria|jenny|guy|google us english|google uk english/i.test(v.name) && v.lang.toLowerCase().startsWith('en'),
    v => v.lang.toLowerCase() === 'en-us',
    v => v.lang.toLowerCase().startsWith('en')
  ];
  for (const matcher of englishOrder) {
    const found = voices.find(matcher);
    if (found) return found;
  }

  return voices[0];
};

const createPngVisualDataUrl = ({
  badge = 'INGREDIENT',
  title = 'Culinary Item',
  subtitle = 'Ingredo Kitchen Guide',
  accent = '#059669',
  bgTop = '#ecfdf5',
  bgBottom = '#d1fae5'
}) => {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createLinearGradient(0, 0, 640, 360);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 360);

  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.09;
  ctx.beginPath();
  ctx.arc(545, 75, 115, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(90, 300, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(320, 118, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(badge).slice(0, 12).toUpperCase(), 320, 119);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(title).slice(0, 44), 320, 198);

  ctx.fillStyle = accent;
  ctx.font = '600 14px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(subtitle).slice(0, 48), 320, 232);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(225, 262, 190, 32);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(225, 262, 190, 32);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('Ingredo Visual Guide', 320, 278);

  return canvas.toDataURL('image/png');
};

const getVisualPhotoUrl = (query = '', type = 'ingredient', title = '') => {
  const q = `${String(query || '')} ${String(title || '')}`.toLowerCase();
  const displayTitle = title || query || 'Culinary Preview';

  if (q.includes('rice') || q.includes('chawal')) {
    return createPngVisualDataUrl({ badge: 'RICE', title: displayTitle, subtitle: 'Aged Basmati / Sela Rice', accent: '#ca8a04', bgTop: '#fefce8', bgBottom: '#fef08a' });
  }
  if (q.includes('chicken') || q.includes('meat') || q.includes('mutton') || q.includes('gosht')) {
    return createPngVisualDataUrl({ badge: 'PROTEIN', title: displayTitle, subtitle: 'Fresh Cut & Preparation', accent: '#e11d48', bgTop: '#fff1f2', bgBottom: '#ffe4e6' });
  }
  if (q.includes('potato') || q.includes('aloo')) {
    return createPngVisualDataUrl({ badge: 'POTATO', title: displayTitle, subtitle: 'Potato Prep Guide', accent: '#d97706', bgTop: '#fffbeb', bgBottom: '#fef3c7' });
  }
  if (q.includes('tomato') || q.includes('tamatar')) {
    return createPngVisualDataUrl({ badge: 'TOMATO', title: displayTitle, subtitle: 'Fresh Tomatoes', accent: '#dc2626', bgTop: '#fef2f2', bgBottom: '#fee2e2' });
  }
  if (q.includes('onion') || q.includes('pyaz') || q.includes('birista')) {
    return createPngVisualDataUrl({ badge: 'ONION', title: displayTitle, subtitle: 'Onions & Golden Birista', accent: '#c026d3', bgTop: '#fdf4ff', bgBottom: '#fae8ff' });
  }
  if (q.includes('yogurt') || q.includes('curd') || q.includes('dahi')) {
    return createPngVisualDataUrl({ badge: 'DAHI', title: displayTitle, subtitle: 'Whisked Yogurt', accent: '#0284c7', bgTop: '#f0f9ff', bgBottom: '#e0f2fe' });
  }
  if (q.includes('spice') || q.includes('masala') || q.includes('ginger') || q.includes('garlic')) {
    return createPngVisualDataUrl({ badge: 'MASALA', title: displayTitle, subtitle: 'Spices & Aromatics', accent: '#ea580c', bgTop: '#fff7ed', bgBottom: '#ffedd5' });
  }
  if (q.includes('mint') || q.includes('coriander') || q.includes('herb') || q.includes('dhania') || q.includes('pudina')) {
    return createPngVisualDataUrl({ badge: 'HERBS', title: displayTitle, subtitle: 'Fresh Mint & Coriander', accent: '#059669', bgTop: '#ecfdf5', bgBottom: '#d1fae5' });
  }

  return type === 'action'
    ? createPngVisualDataUrl({ badge: 'STEP', title: displayTitle, subtitle: 'Cooking Action Guide', accent: '#d97706', bgTop: '#fffbeb', bgBottom: '#fef3c7' })
    : createPngVisualDataUrl({ badge: 'ITEM', title: displayTitle, subtitle: 'Kitchen Ingredient', accent: '#059669', bgTop: '#ecfdf5', bgBottom: '#d1fae5' });
};

const renderFormattedText = (text = '') => {
  const lines = String(text).split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={idx} className="h-2" />;
    }

    const formatInlineBold = (str) => {
      const parts = str.split(/(\*\*[^*]+\*\*)/g);
      return parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-extrabold text-slate-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={pIdx}>{part}</React.Fragment>;
      });
    };

    if (trimmed.startsWith('### ')) {
      return (
        <h4 key={idx} className="text-sm font-black text-emerald-800 mt-2.5 mb-1">
          {formatInlineBold(trimmed.slice(4))}
        </h4>
      );
    }

    if (trimmed.startsWith('## ')) {
      return (
        <h3 key={idx} className="text-base font-black text-slate-900 mt-3 mb-1.5 border-b border-slate-100 pb-1">
          {formatInlineBold(trimmed.slice(3))}
        </h3>
      );
    }

    if (/^[-•*]\s+/.test(trimmed)) {
      const content = trimmed.replace(/^[-•*]\s+/, '');
      return (
        <div key={idx} className="flex items-start gap-2.5 pl-1 my-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
          <span className="flex-1 leading-relaxed text-slate-700">{formatInlineBold(content)}</span>
        </div>
      );
    }

    const numMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
    if (numMatch) {
      return (
        <div key={idx} className="flex items-start gap-2.5 pl-0.5 my-1.5">
          <span className="w-5 h-5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
            {numMatch[1]}
          </span>
          <span className="flex-1 leading-relaxed text-slate-700">{formatInlineBold(numMatch[2])}</span>
        </div>
      );
    }

    return (
      <p key={idx} className="leading-relaxed text-slate-700 my-0.5">
        {formatInlineBold(line)}
      </p>
    );
  });
};

const VEGETABLE_CUTS = [
  { name: "Julienne (Matchstick)", size: "1/8 x 1/8 x 2 inches", use: "Noodles, Stir-fry, Salads" },
  { name: "Brunoise (Fine Dice)", size: "1/8 inch cubes", use: "Garnishes, Soups, Sauces" },
  { name: "Medium Dice (Cubes)", size: "1/2 inch cubes", use: "Stews, Salads, Soups" },
  { name: "Chiffonade (Ribbons)", size: "Thinly shredded ribbons", use: "Herbs, Basil, Spinach garnish" }
];

const SUGGESTIONS = [
  { label: 'Leftovers & Fridge Scan', icon: '📸', prompt: 'I have some leftover ingredients in my fridge. Can you suggest 3 creative recipes and ask what ingredients I have?' },
  { label: 'Roman Urdu Karahi Recipe', icon: '🇵🇰', prompt: 'Mujhe Roman Urdu mein ek achi Chicken Karahi ki recipe batao ingredients aur step-by-step timing ke sath.' },
  { label: 'Vegetable Cutting Skills', icon: '🔪', prompt: 'Classical vegetable cutting techniques jaise Julienne, Brunoise aur Chiffonade ke sizes aur uses samjhao.' },
  { label: 'Potatoes & Onions Dish', icon: '🥔', prompt: 'Mere paas aloo aur pyaz hain, in se kya bana sakta hoon aur kaise?' },
  { label: 'Quick 15-Min Dinner', icon: '⚡', prompt: 'Give me a quick 15-minute healthy dinner idea with clear steps and timings.' }
];

const HERO_PROMPTS = [
  "Turn leftover fridge ingredients into creative meal ideas...",
  "Get a step-by-step Chicken Karahi recipe in Roman Urdu with timings...",
  "Learn classical knife cuts: Julienne, Brunoise, and Chiffonade...",
  "Plan a quick 15-minute high-protein skillet dinner..."
];

const FOLLOW_UP_CHIPS = [
  { label: 'Full Recipe & Timings', prompt: 'Give me the complete step-by-step recipe with ingredients and cooking times for this.' },
  { label: 'Roman Urdu mein samjhao', prompt: 'Isi ko Roman Urdu mein step-by-step aur aasaan andaaz mein samjhao.' },
  { label: 'Shorter version', prompt: 'Keep this brief and easy to scan.' }
];

export default function GeminiChatView({
  onStartCooking,
  onAddToGrocery,
  pantry = [],
  activeSessionId: externalSessionId,
  initialMessages = [],
  onSessionUpdate,
  onNewChatRequest
}) {
  const [messages, setMessages] = useState(initialMessages || []);
  const [sessionId, setSessionId] = useState(() => externalSessionId || ('chat_' + Date.now()));

  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageMime, setImageMime] = useState('image/jpeg');
  const [loading, setLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [heroPromptIdx, setHeroPromptIdx] = useState(0);
  const [showKnifeModal, setShowKnifeModal] = useState(false);
  const [visualPreview, setVisualPreview] = useState(null);

  const [memories, setMemories] = useState(() => {
    try {
      const saved = localStorage.getItem('ingredo_ai_memory');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [memoryToast, setMemoryToast] = useState(null);
  const [newMemoryFact, setNewMemoryFact] = useState('');
  const [newMemoryCat, setNewMemoryCat] = useState('Preference');
  const [isSavingMemory, setIsSavingMemory] = useState(false);

  const [voiceState, setVoiceState] = useState(VOICE_STATES.IDLE);
  const [speechLang] = useState('en-US');
  const [interimSpeech, setInterimSpeech] = useState('');
  const [voiceError, setVoiceError] = useState('');

  const [showCameraModal, setShowCameraModal] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [activeTTSId, setActiveTTSId] = useState(null);
  const [activeModalRecipe, setActiveModalRecipe] = useState(null);

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const messagesEndRef = useRef(null);

  const stopAllVoicePlayback = () => {
    try {
      speechService.stop();
    } catch {}
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setActiveTTSId(null);
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  useEffect(() => {
    if (externalSessionId && externalSessionId !== sessionId) {
      setSessionId(externalSessionId);
      setMessages(Array.isArray(initialMessages) ? initialMessages : []);
      setSelectedImage(null);
      setLoading(false);
      setChatError('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      stopAllVoicePlayback();
    }
  }, [externalSessionId, initialMessages, sessionId]);

  useEffect(() => {
    api.ai.getMemory().then(res => {
      if (res && res.memories && Array.isArray(res.memories)) {
        setMemories(res.memories);
        localStorage.setItem('ingredo_ai_memory', JSON.stringify(res.memories));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (messages.length === 0) return;

    const firstUserMsg = messages.find(m => m.role === 'user')?.text || 'Culinary Chat';
    const title = firstUserMsg.replace(/\s+/g, ' ').trim().slice(0, 48);
    const updatedSession = {
      id: sessionId,
      title,
      updatedAt: new Date().toISOString(),
      messageCount: messages.length,
      messages
    };

    try {
      const existing = JSON.parse(localStorage.getItem('ingredo_chat_sessions') || '[]');
      const next = [updatedSession, ...existing.filter(s => s.id !== sessionId)].slice(0, 30);
      localStorage.setItem('ingredo_chat_sessions', JSON.stringify(next));
      onSessionUpdate?.(updatedSession, next);
    } catch {}

    const timer = setTimeout(() => {
      api.ai.saveSession?.({
        sessionId,
        title,
        messages
      }).catch(() => {});
    }, 600);

    return () => clearTimeout(timer);
  }, [messages, sessionId, onSessionUpdate]);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroPromptIdx(prev => (prev + 1) % HERO_PROMPTS.length);
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, interimSpeech, chatError]);

  useEffect(() => {
    const unsubscribe = speechService.subscribeState((state) => {
      setVoiceState(state);
      if (state === VOICE_STATES.IDLE) {
        setInterimSpeech('');
      }
    });

    return () => {
      unsubscribe();
      stopAllVoicePlayback();
    };
  }, []);

  const openInlineVisual = ({ title, query, type = 'ingredient' }) => {
    const cleanQuery = String(query || title || 'Culinary item').trim();
    setVisualPreview({
      title: title || cleanQuery,
      query: cleanQuery,
      type,
      img: getVisualPhotoUrl(cleanQuery, type, title)
    });
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleClearImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const startCamera = async () => {
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      alert('Camera unavailable or permission denied. You can use the file upload icon instead.');
      setShowCameraModal(false);
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

    setSelectedImage(dataUrl);
    setImageMime('image/jpeg');
    stopCamera();
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setShowCameraModal(false);
  };

  const toggleVoiceInput = () => {
    setVoiceError('');

    if (voiceState === VOICE_STATES.LISTENING) {
      speechService.stopListening();
      setInterimSpeech('');
      return;
    }

    speechService.startListening(
      (finalTranscript) => {
        if (finalTranscript) {
          setInput(prev => (prev ? `${prev} ${finalTranscript}` : finalTranscript));
        }
        setInterimSpeech('');
      },
      (err) => {
        setVoiceError(err);
        setInterimSpeech('');
        setTimeout(() => setVoiceError(''), 5000);
      },
      {
        lang: speechLang,
        continuous: false,
        onInterim: (interim) => {
          setInterimSpeech(interim);
        }
      }
    );
  };

  const getSpeechTextForMessage = (msg) => {
    const parsed = parseRecipeJson(msg.text);
    if (parsed) {
      const ingText = (parsed.ingredientsList || []).map(i => i.ingredient).join(', ');
      const stepsText = (parsed.cookingGuideSteps || [])
        .map(s => `Step ${s.stepIndex}: ${s.instructionText}`)
        .join('. ');
      return `${parsed.recipeTitle}. Ingredients: ${ingText}. ${stepsText}`;
    }
    if (msg.analysis) {
      const dish = msg.analysis.dishName || msg.analysis.identifiedDish || '';
      const steps = (msg.analysis.recipe?.cookingSteps || msg.analysis.instructions || [])
        .map(s => `Step ${s.step}: ${s.text}`)
        .join('. ');
      return `${dish}. ${msg.analysis.romanUrduSummary || msg.analysis.description || ''}. ${steps}`;
    }
    return msg.text || '';
  };

  const toggleTTS = (msg) => {
    const id = msg.id;
    if (activeTTSId === id) {
      stopAllVoicePlayback();
      return;
    }

    stopAllVoicePlayback();
    const rawSpeechText = getSpeechTextForMessage(msg);
    if (!rawSpeechText.trim()) return;

    const isRomanUrdu = detectRomanUrdu(rawSpeechText);
    const cleanSpeech = cleanTextForSpeech(rawSpeechText, isRomanUrdu);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      synth.cancel();

      const voices = synth.getVoices();
      const selectedVoice = pickBestVoice(voices, isRomanUrdu);

      const chunks = cleanSpeech
        .split(/(?<=[.!?।])\s+/)
        .map(s => s.trim())
        .filter(Boolean);

      if (!chunks.length) return;
      setActiveTTSId(id);

      let index = 0;
      const speakNextChunk = () => {
        if (index >= chunks.length) {
          setActiveTTSId(null);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        if (selectedVoice) {
          utterance.voice = selectedVoice;
          utterance.lang = selectedVoice.lang;
        } else {
          utterance.lang = isRomanUrdu ? 'hi-IN' : 'en-US';
        }
        utterance.rate = isRomanUrdu ? 0.94 : 0.98;
        utterance.pitch = 1.02;

        utterance.onend = () => {
          index += 1;
          speakNextChunk();
        };
        utterance.onerror = () => {
          setActiveTTSId(null);
        };
        synth.speak(utterance);
      };

      speakNextChunk();
    } else {
      setActiveTTSId(id);
      speechService.speak(cleanSpeech, () => setActiveTTSId(null), isRomanUrdu ? 'ur-PK' : 'en-US');
    }
  };

  const handleAddMemory = async (e) => {
    if (e) e.preventDefault();
    if (!newMemoryFact.trim()) return;
    setIsSavingMemory(true);
    try {
      const res = await api.ai.addMemory({
        category: newMemoryCat,
        fact: newMemoryFact.trim()
      });
      if (res && res.memories) {
        setMemories(res.memories);
        localStorage.setItem('ingredo_ai_memory', JSON.stringify(res.memories));
      }
      setMemoryToast({
        fact: newMemoryFact.trim(),
        category: newMemoryCat
      });
      setNewMemoryFact('');
      setTimeout(() => setMemoryToast(null), 4000);
    } catch (err) {
      console.warn('Failed to add memory:', err);
    } finally {
      setIsSavingMemory(false);
    }
  };

  const handleDeleteMemory = async (id) => {
    try {
      const res = await api.ai.deleteMemory(id);
      if (res && res.memories) {
        setMemories(res.memories);
        localStorage.setItem('ingredo_ai_memory', JSON.stringify(res.memories));
      } else {
        setMemories(prev => {
          const updated = prev.filter(m => m.id !== id);
          localStorage.setItem('ingredo_ai_memory', JSON.stringify(updated));
          return updated;
        });
      }
    } catch {
      setMemories(prev => {
        const updated = prev.filter(m => m.id !== id);
        localStorage.setItem('ingredo_ai_memory', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const handleResetMemories = async () => {
    if (window.confirm("Are you sure you want to clear all saved memories in the AI model?")) {
      try {
        await api.ai.resetMemory();
      } catch {}
      setMemories([]);
      localStorage.removeItem('ingredo_ai_memory');
    }
  };

  const buildHistoryPayload = (sourceMessages) => {
    return sourceMessages
      .slice(-MAX_CLIENT_HISTORY)
      .map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        text:
          m.text ||
          (m.analysis
            ? `Dish: ${m.analysis.dishName || m.analysis.identifiedDish || ''}. ${m.analysis.description || ''}`
            : '')
      }))
      .filter(h => h.text && h.text.trim().length > 0);
  };

  const handleSend = async (overrideText) => {
    const rawText = (overrideText || input).trim();
    if ((!rawText && !selectedImage) || loading) return;

    const userMsgId = 'msg_' + Date.now();
    const currentImg = selectedImage;
    const currentMime = imageMime;

    const userMsg = {
      id: userMsgId,
      role: 'user',
      text: rawText || 'Scan this food photo and provide a complete recipe with timings.',
      image: currentImg
    };

    const previousConversation = [...messages];
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSelectedImage(null);
    setChatError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setLoading(true);

    try {
      const apiKey = localStorage.getItem('ingredo_gemini_key') || '';

      if (currentImg) {
        const res = await withTimeout(
          api.ai.scanVision({
            imageBase64: currentImg,
            mimeType: currentMime,
            prompt: rawText,
            apiKey
          }),
          22000
        );

        if (res && res.analysis) {
          setMessages(prev => [
            ...prev,
            {
              id: 'resp_' + Date.now(),
              role: 'assistant',
              isVisionResult: true,
              analysis: res.analysis,
              text: res.analysis.romanUrduSummary || res.analysis.description || ''
            }
          ]);
        } else {
          setChatError(res?.error || 'Could not analyze the image. Please try again.');
        }
      } else {
        const historyPayload = buildHistoryPayload(previousConversation);
        const res = await withTimeout(
          api.ai.chat({
            message: rawText,
            history: historyPayload,
            apiKey
          }),
          20000
        );

        if (res && res.detectedMemory) {
          setMemoryToast(res.detectedMemory);
          setTimeout(() => setMemoryToast(null), 4500);
        }
        if (res && res.memories) {
          setMemories(res.memories);
          localStorage.setItem('ingredo_ai_memory', JSON.stringify(res.memories));
        }

        const replyText = typeof res?.reply === 'string' ? res.reply.trim() : '';
        if (replyText) {
          setMessages(prev => [
            ...prev,
            {
              id: 'resp_' + Date.now(),
              role: 'assistant',
              text: replyText,
              originalPrompt: rawText
            }
          ]);
        } else {
          setChatError(res?.error || 'No response was returned. Please try again.');
        }
      }
    } catch (err) {
      setChatError(
        err?.message === 'Request timed out'
          ? 'The response took a bit too long. Please try again.'
          : 'Unable to reach Ingredo right now. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const copyText = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openRecipeModalFromAnalysis = (analysis) => {
    const dishName = analysis.dishName || analysis.identifiedDish || 'Scanned Culinary Dish';
    const recipeData = analysis.recipe || {};

    const modalData = {
      dishName,
      description: analysis.description,
      prepTime: recipeData.prepTime ? `${recipeData.prepTime} mins` : (analysis.prepTime ? `${analysis.prepTime} mins` : '10 mins'),
      cookTime: recipeData.cookingTime ? `${recipeData.cookingTime} mins` : (analysis.cookTime ? `${analysis.cookTime} mins` : '20 mins'),
      servings: recipeData.servings || analysis.servings || 4,
      calories: analysis.calories || 380,
      cuisine: analysis.cuisine || 'Master Chef Special',
      chefProTip: recipeData.chefTip || analysis.chefProTip,
      image: analysis.scannedImage || createPngVisualDataUrl({ badge: 'DISH', title: dishName, subtitle: 'Scanned Dish' }),
      ingredients: (recipeData.ingredients || analysis.ingredients || []).map(i =>
        `${i.amount || ''} ${i.unit || ''} ${i.name || ''} ${i.isEstimated ? '(estimated)' : ''}`.trim()
      ),
      instructions: (recipeData.cookingSteps || analysis.instructions || []).map(inst => ({
        step: inst.step,
        text: inst.text,
        time: inst.timer ? `${inst.timer} mins` : null,
        tip: inst.tip
      }))
    };
    setActiveModalRecipe(modalData);
  };

  const isHeroState = messages.length === 0 && !loading && !chatError;

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f0f4f9] relative overflow-hidden select-none">
      {/* Top Session Status Bar */}
      <div className="h-10 px-4 sm:px-6 flex items-center justify-between z-10 flex-shrink-0 bg-white/60 backdrop-blur-md border-b border-slate-200/50">
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{messages.length > 0 ? 'Active Kitchen AI Session' : 'Ingredo AI Neural Core'}</span>
          </span>

          {(voiceState !== VOICE_STATES.IDLE || activeTTSId) && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse ${
              voiceState === VOICE_STATES.LISTENING
                ? 'bg-rose-100 text-rose-700'
                : activeTTSId || voiceState === VOICE_STATES.SPEAKING
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-700'
            }`}>
              {voiceState === VOICE_STATES.LISTENING && <Mic size={10} />}
              {(activeTTSId || voiceState === VOICE_STATES.SPEAKING) && <Volume2 size={10} />}
              {activeTTSId ? 'SPEAKING' : voiceState}
            </span>
          )}
        </div>
      </div>

      {/* Dynamic Memory Toast Notification */}
      {memoryToast && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-auto">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/95 text-white backdrop-blur-md shadow-2xl border border-emerald-400/60 text-xs">
            <Brain size={14} className="text-emerald-400 animate-pulse shrink-0" />
            <span className="text-slate-300">Memory Saved:</span>
            <span className="font-bold text-emerald-300 max-w-[220px] sm:max-w-xs truncate">"{memoryToast.fact}"</span>
            <button
              onClick={() => setShowMemoryModal(true)}
              className="ml-1.5 text-[10px] font-bold text-emerald-400 hover:text-emerald-200 underline cursor-pointer shrink-0"
            >
              View
            </button>
            <button onClick={() => setMemoryToast(null)} className="ml-1 text-slate-400 hover:text-white cursor-pointer shrink-0">
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      {/* Main Conversation / Hero Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 pb-36 flex flex-col">
        {isHeroState ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-2xl mx-auto my-auto w-full py-4 animate-in fade-in zoom-in-95 duration-500">
            <div className="relative mb-4 flex items-center justify-center">
              <div className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full border border-dashed border-emerald-400/30 animate-spin-slow pointer-events-none" />
              <div className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-gradient-to-tr from-emerald-500/25 via-teal-400/20 to-cyan-500/25 blur-2xl animate-orb-pulse pointer-events-none" />

              <div className="relative z-10 p-3 sm:p-4 rounded-3xl bg-white/75 backdrop-blur-md border border-white/90 shadow-xl shadow-emerald-500/10 hover:scale-105 transition-all duration-300">
                <IngredoFullLogo width={220} />
              </div>

              <div className="absolute -top-3 -left-6 sm:-left-12 z-20 animate-float-slow">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-emerald-200/80 text-[10px] font-bold text-emerald-800 shadow-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  <span>Vision AI</span>
                </div>
              </div>

              <div className="absolute -top-2 -right-6 sm:-right-12 z-20 animate-float-reverse">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-amber-200/80 text-[10px] font-bold text-amber-800 shadow-md">
                  <Flame size={11} className="text-amber-500" />
                  <span>Quick Meals</span>
                </div>
              </div>

              <div className="absolute -bottom-3 -left-4 sm:-left-10 z-20 animate-float-reverse">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-teal-200/80 text-[10px] font-bold text-teal-800 shadow-md">
                  <Scissors size={11} className="text-teal-600" />
                  <span>Knife Cuts</span>
                </div>
              </div>

              <div className="absolute -bottom-3 -right-4 sm:-right-10 z-20 animate-float-slow">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-cyan-200/80 text-[10px] font-bold text-cyan-800 shadow-md">
                  <Clock size={11} className="text-cyan-600" />
                  <span>Step Timers</span>
                </div>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight leading-tight mt-1">
              How can I help you <span className="text-shimmer">cook today?</span>
            </h1>

            <div
              onClick={() => handleSend(HERO_PROMPTS[heroPromptIdx])}
              className="mt-3 group cursor-pointer inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 hover:bg-white backdrop-blur-sm border border-emerald-200/80 shadow-xs hover:shadow-md hover:border-emerald-400 transition-all duration-300 max-w-lg"
              title="Click to send this prompt"
            >
              <Sparkles size={13} className="text-emerald-600 shrink-0 animate-spin-slow" />
              <p className="text-[11px] sm:text-xs text-slate-600 group-hover:text-emerald-700 font-semibold truncate transition-colors">
                {HERO_PROMPTS[heroPromptIdx]}
              </p>
              <span className="text-[10px] font-bold text-emerald-600 px-2 py-0.5 rounded-md bg-emerald-50 shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition">
                Ask
              </span>
            </div>

            <div className="mt-6 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="bento-card p-3.5 sm:p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80 hover:border-emerald-300 shadow-xs cursor-pointer group relative overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white transition-colors duration-300">
                    <Camera size={16} />
                  </div>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Multimodal
                  </span>
                </div>
                <h4 className="mt-2.5 font-bold text-slate-800 text-xs sm:text-sm group-hover:text-emerald-700 transition-colors">
                  Visual Fridge Scan
                </h4>
                <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Snap or upload a food or ingredient photo to identify items and get recipe ideas.
                </p>
              </div>

              <div
                onClick={() => handleSend("Give me a quick 15-minute dinner idea with practical steps and timings.")}
                className="bento-card p-3.5 sm:p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80 hover:border-amber-300 shadow-xs cursor-pointer group relative overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors duration-300">
                    <Flame size={16} />
                  </div>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                    Express
                  </span>
                </div>
                <h4 className="mt-2.5 font-bold text-slate-800 text-xs sm:text-sm group-hover:text-amber-700 transition-colors">
                  Rapid 15-Min Meals
                </h4>
                <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Fast, practical cooking guides with clear heat control and realistic timings.
                </p>
              </div>

              <div className="bento-card p-3.5 sm:p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80 hover:border-teal-300 shadow-xs group relative overflow-hidden">
                <div className="flex items-start justify-between">
                  <div
                    onClick={() => handleSend("Explain classical vegetable cutting techniques like Julienne, Brunoise, and Chiffonade with sizes.")}
                    className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 group-hover:bg-teal-500 group-hover:text-white transition-colors duration-300 cursor-pointer"
                  >
                    <Scissors size={16} />
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowKnifeModal(true);
                    }}
                    className="text-[9px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 hover:bg-teal-600 hover:text-white transition px-2 py-0.5 rounded-full flex items-center gap-1 cursor-pointer"
                    title="View Knife Cuts Specs Sheet"
                  >
                    <span>Specs</span>
                    <ExternalLink size={9} />
                  </button>
                </div>
                <div
                  onClick={() => handleSend("Explain classical vegetable cutting techniques like Julienne, Brunoise, and Chiffonade with sizes.")}
                  className="cursor-pointer"
                >
                  <h4 className="mt-2.5 font-bold text-slate-800 text-xs sm:text-sm group-hover:text-teal-700 transition-colors">
                    Master Knife Cuts
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Julienne, Brunoise, and Chiffonade dimensions and everyday kitchen uses.
                  </p>
                </div>
              </div>

              <div
                onClick={() => handleSend("Mujhe Roman Urdu mein Chicken Karahi ki recipe batao ingredients aur timing ke sath.")}
                className="bento-card p-3.5 sm:p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80 hover:border-cyan-300 shadow-xs cursor-pointer group relative overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div className="w-8 h-8 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-600 group-hover:bg-cyan-500 group-hover:text-white transition-colors duration-300">
                    <ChefHat size={16} />
                  </div>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full">
                    Bilingual
                  </span>
                </div>
                <h4 className="mt-2.5 font-bold text-slate-800 text-xs sm:text-sm group-hover:text-cyan-700 transition-colors">
                  Natural Urdu & English
                </h4>
                <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Conversational cooking help in English, Urdu, Roman Urdu, or Hindi.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto w-full py-6 space-y-6">
            {messages.map((msg, mIdx) => {
              const isLastAssistant = msg.role === 'assistant' && mIdx === messages.length - 1;
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-9 h-9 rounded-2xl bg-white border border-slate-200 flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5">
                      <IngredoLogo size={24} />
                    </div>
                  )}

                  <div className={`max-w-[88%] flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    {msg.image && (
                      <div className="mb-2 max-w-xs rounded-2xl overflow-hidden border-2 border-emerald-500 shadow-md">
                        <img src={msg.image} alt="User Upload" className="w-full h-auto object-cover max-h-56" />
                      </div>
                    )}

                    {msg.isVisionResult && msg.analysis ? (
                      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-sm w-full space-y-4 animate-scaleUp text-slate-800">
                        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                                Vision Identified
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border ${
                                msg.analysis.confidenceLevel === 'Low' || (msg.analysis.confidence && parseInt(msg.analysis.confidence) < 70)
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : msg.analysis.confidenceLevel === 'Medium'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}>
                                {msg.analysis.confidence || '95%'} • {msg.analysis.confidenceLevel || 'High'} Confidence
                              </span>
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mt-1">
                              {msg.analysis.dishName || msg.analysis.identifiedDish}
                            </h3>
                            <p className="text-xs text-slate-500">{msg.analysis.cuisine} • {msg.analysis.category}</p>
                          </div>
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-xs font-bold text-slate-700">
                            <Clock className="w-3.5 h-3.5 text-emerald-600" />
                            {(msg.analysis.recipe?.prepTime || msg.analysis.prepTime || 10) + (msg.analysis.recipe?.cookingTime || msg.analysis.cookTime || 20)}m
                          </div>
                        </div>

                        {msg.analysis.safetyNote && (
                          <div className={`p-3 rounded-2xl text-xs flex items-start gap-2 border ${
                            msg.analysis.confidenceLevel === 'Low' || (msg.analysis.confidence && parseInt(msg.analysis.confidence) < 70)
                              ? 'bg-amber-50 border-amber-300 text-amber-950 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}>
                            <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${
                              msg.analysis.confidenceLevel === 'Low' ? 'text-amber-600' : 'text-slate-400'
                            }`} />
                            <div className="flex-1">
                              <span className="font-bold block mb-0.5">
                                {msg.analysis.confidenceLevel === 'Low' ? 'Confidence Notice:' : 'Dietary Note:'}
                              </span>
                              <span>{msg.analysis.safetyNote}</span>
                            </div>
                          </div>
                        )}

                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                          {msg.analysis.description}
                        </p>

                        {msg.analysis.romanUrduSummary && (
                          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl text-xs text-emerald-900">
                            <strong>Summary:</strong> {msg.analysis.romanUrduSummary}
                          </div>
                        )}

                        {(msg.analysis.visibleIngredients || msg.analysis.detectedIngredients) && (
                          <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-2">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                              <Utensils size={13} className="text-emerald-600" /> Detected Ingredients:
                            </h4>
                            <div className="flex flex-wrap gap-1.5">
                              {(msg.analysis.visibleIngredients || msg.analysis.detectedIngredients || []).map((item, iIdx) => (
                                <span key={iIdx} className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 font-semibold flex items-center gap-1.5 shadow-2xs">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                                  {item}
                                </span>
                              ))}
                              {(msg.analysis.likelyIngredients || []).map((item, lIdx) => (
                                <span key={'l_' + lIdx} className="px-2.5 py-1 rounded-xl bg-slate-100/80 border border-dashed border-slate-300 text-xs text-slate-500 font-medium flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                                  {item} (likely)
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.analysis.dishesYouCanMake && msg.analysis.dishesYouCanMake.length > 0 && (
                          <div className="p-4 bg-emerald-50/90 border border-emerald-200/80 rounded-2xl space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-emerald-600" />
                                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-900">
                                  Dish Ideas
                                </h4>
                              </div>
                              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                                {msg.analysis.dishesYouCanMake.length} Options
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-2">
                              {msg.analysis.dishesYouCanMake.map((dish, dIdx) => (
                                <button
                                  key={dIdx}
                                  onClick={() => handleSend(`Tell me more about ${dish}`)}
                                  className="text-left p-3 bg-white hover:bg-emerald-100/80 border border-emerald-200/70 rounded-xl text-xs font-bold text-emerald-950 transition flex items-center justify-between group shadow-xs"
                                >
                                  <div className="flex items-start gap-2.5">
                                    <span className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">
                                      {dIdx + 1}
                                    </span>
                                    <p className="font-extrabold text-slate-900">{dish}</p>
                                  </div>
                                  <span className="text-[10px] text-emerald-700 font-bold group-hover:underline shrink-0 ml-2">
                                    Ask →
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div>
                          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                            Recipe Ingredients
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(msg.analysis.recipe?.ingredients || msg.analysis.ingredients || []).map((ing, i) => (
                              <div key={i} className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-xs flex justify-between items-center">
                                <span className="font-semibold text-slate-700">{ing.name}</span>
                                <span className="font-bold text-emerald-700">{ing.amount} {ing.unit}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                            Cooking Steps & Timers
                          </h4>
                          <div className="space-y-2.5">
                            {(msg.analysis.recipe?.cookingSteps || msg.analysis.instructions || []).map((inst, i) => (
                              <div key={i} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs flex items-start gap-2.5">
                                <span className="w-5 h-5 rounded-lg bg-emerald-600 text-white font-black text-[10px] flex items-center justify-center flex-shrink-0">
                                  {inst.step}
                                </span>
                                <div className="flex-1">
                                  <p className="font-medium text-slate-800 leading-relaxed">{inst.text}</p>
                                  {inst.tip && <p className="text-[10px] text-emerald-700 font-bold mt-0.5">Tip: {inst.tip}</p>}
                                </div>
                                {inst.timer > 0 && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-black flex items-center gap-1 flex-shrink-0">
                                    <Clock className="w-3 h-3" /> {inst.timer}m
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onAddToGrocery(msg.analysis.recipe?.ingredients || msg.analysis.ingredients || [])}
                              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center gap-1"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              Add to Grocery
                            </button>
                            <button
                              onClick={() => openRecipeModalFromAnalysis(msg.analysis)}
                              className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl transition flex items-center gap-1 border border-emerald-200"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                              Interactive Reader
                            </button>
                          </div>

                          <button
                            onClick={() => onStartCooking({
                              id: msg.analysis.id || 'scan_' + Date.now(),
                              title: msg.analysis.dishName || msg.analysis.identifiedDish,
                              cuisine: msg.analysis.cuisine,
                              difficulty: msg.analysis.difficulty,
                              prepTime: msg.analysis.recipe?.prepTime || msg.analysis.prepTime,
                              cookTime: msg.analysis.recipe?.cookingTime || msg.analysis.cookTime,
                              servings: msg.analysis.recipe?.servings || msg.analysis.servings,
                              calories: msg.analysis.calories,
                              image: msg.analysis.scannedImage,
                              description: msg.analysis.description,
                              ingredients: msg.analysis.recipe?.ingredients || msg.analysis.ingredients,
                              instructions: msg.analysis.recipe?.cookingSteps || msg.analysis.instructions
                            })}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-md transition flex items-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Start Cooking Mode
                          </button>
                        </div>
                      </div>
                    ) : msg.role === 'assistant' && parseRecipeJson(msg.text) ? (
                      (() => {
                        const recipe = parseRecipeJson(msg.text);
                        const totalTime = (recipe.cookingGuideSteps || []).reduce((acc, s) => acc + (Number(s.estimatedMinutes) || 0), 0) || 20;

                        return (
                          <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-sm w-full space-y-4 animate-scaleUp text-slate-800">
                            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                              <div>
                                <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                                  Structured Recipe Data
                                </span>
                                <h3 className="text-xl font-black text-slate-900 mt-1 uppercase tracking-wide">
                                  {recipe.recipeTitle}
                                </h3>
                              </div>
                              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-xs font-bold text-slate-700">
                                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                                {totalTime}m total
                              </div>
                            </div>

                            {recipe.ingredientsList && recipe.ingredientsList.length > 0 && (
                              <div>
                                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                                  <Utensils size={13} className="text-emerald-600" /> INGREDIENTS LIST
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {recipe.ingredientsList.map((item, idx) => {
                                    const query = item.imageSearchQuery || item.ingredient;
                                    const thumbUrl = getVisualPhotoUrl(query, 'ingredient', item.ingredient);

                                    return (
                                      <div
                                        key={idx}
                                        className="p-2 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs flex items-center gap-2.5 hover:border-emerald-300 transition"
                                      >
                                        <img
                                          src={thumbUrl}
                                          alt={item.ingredient}
                                          onClick={() => openInlineVisual({
                                            title: item.ingredient,
                                            query,
                                            type: 'ingredient'
                                          })}
                                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 cursor-pointer hover:scale-105 transition"
                                          title="Click to enlarge"
                                        />
                                        <span className="font-semibold text-slate-700 flex-1 leading-snug">
                                          {item.ingredient}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => openInlineVisual({
                                            title: item.ingredient,
                                            query,
                                            type: 'ingredient'
                                          })}
                                          className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 transition flex items-center gap-1 text-[10px] font-bold shrink-0 cursor-pointer"
                                        >
                                          <ImageIcon size={11} />
                                          <span>Visual</span>
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {recipe.cookingGuideSteps && recipe.cookingGuideSteps.length > 0 && (
                              <div>
                                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                                  <Flame size={13} className="text-amber-600" /> COOKING GUIDE STEPS
                                </h4>
                                <div className="space-y-2.5">
                                  {recipe.cookingGuideSteps.map((step, idx) => (
                                    <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs flex items-start gap-2.5">
                                      <span className="w-5 h-5 rounded-lg bg-emerald-600 text-white font-black text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">
                                        {step.stepIndex || idx + 1}
                                      </span>
                                      <div className="flex-1 space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          {step.estimatedMinutes > 0 && (
                                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-black flex items-center gap-1">
                                              <Clock className="w-3 h-3" /> {step.estimatedMinutes}m
                                            </span>
                                          )}
                                          {step.intensityLevel && step.intensityLevel !== 'None' && (
                                            <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold flex items-center gap-1">
                                              <Flame className="w-3 h-3 text-rose-500" /> {step.intensityLevel} Heat
                                            </span>
                                          )}
                                        </div>
                                        <p className="font-medium text-slate-800 leading-relaxed">{step.instructionText}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => openInlineVisual({
                                          title: `Step ${step.stepIndex || idx + 1}`,
                                          query: step.imageSearchQuery || step.instructionText,
                                          type: 'action'
                                        })}
                                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition flex items-center gap-1 text-[10px] font-bold shrink-0 mt-0.5 cursor-pointer"
                                      >
                                        <ImageIcon size={11} className="text-emerald-600" />
                                        <span>Action</span>
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => onAddToGrocery(
                                  (recipe.ingredientsList || []).map(i => ({ name: i.ingredient, amount: '1', unit: 'item' }))
                                )}
                                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center gap-1"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                Add to Grocery
                              </button>

                              <button
                                type="button"
                                onClick={() => onStartCooking({
                                  id: 'rec_' + Date.now(),
                                  title: recipe.recipeTitle,
                                  cuisine: 'Desi / Fusion',
                                  difficulty: 'Medium',
                                  prepTime: 10,
                                  cookTime: totalTime,
                                  servings: 4,
                                  calories: 420,
                                  image: createPngVisualDataUrl({ badge: 'COOK', title: recipe.recipeTitle, subtitle: 'Timed Cooking Mode' }),
                                  description: `${recipe.recipeTitle} with step-by-step timed cooking guide.`,
                                  ingredients: (recipe.ingredientsList || []).map(i => ({ name: i.ingredient, amount: '', unit: '' })),
                                  instructions: (recipe.cookingGuideSteps || []).map(s => ({
                                    step: s.stepIndex,
                                    text: s.instructionText,
                                    timer: s.estimatedMinutes
                                  }))
                                })}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-md transition flex items-center gap-1.5"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                Start Cooking Mode
                              </button>
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      <div
                        className={`px-4 py-3.5 rounded-3xl text-xs sm:text-sm shadow-xs ${
                          msg.role === 'user'
                            ? 'bg-emerald-600 text-white font-medium rounded-tr-none whitespace-pre-line'
                            : 'bg-white border border-slate-200/90 text-slate-800 rounded-tl-none space-y-0.5'
                        }`}
                      >
                        {msg.role === 'user' ? msg.text : renderFormattedText(msg.text)}
                      </div>
                    )}

                    {msg.role === 'assistant' && (
                      <>
                        <div className="flex items-center gap-3 mt-1.5 pl-2 text-slate-400">
                          <button
                            onClick={() => copyText(msg.text || (msg.analysis ? msg.analysis.description : ''), msg.id)}
                            className="hover:text-slate-700 p-1 transition flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                          >
                            {copiedId === msg.id ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                          </button>

                          <button
                            onClick={() => toggleTTS(msg)}
                            className={`hover:text-emerald-700 p-1 transition flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                              activeTTSId === msg.id ? 'text-emerald-600 font-bold' : ''
                            }`}
                          >
                            {activeTTSId === msg.id ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
                                <span className="text-rose-600">Stop Voice</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Voice Narration</span>
                              </>
                            )}
                          </button>

                          {msg.originalPrompt && (
                            <button
                              onClick={() => handleSend(msg.originalPrompt)}
                              className="hover:text-slate-700 p-1 transition flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Retry</span>
                            </button>
                          )}
                        </div>

                        {isLastAssistant && !loading && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-2 pl-1">
                            {FOLLOW_UP_CHIPS.map((chip, cIdx) => (
                              <button
                                key={cIdx}
                                type="button"
                                onClick={() => handleSend(chip.prompt)}
                                className="px-2.5 py-1 rounded-full bg-white hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200/90 hover:border-emerald-300 text-[11px] font-semibold shadow-2xs transition cursor-pointer"
                              >
                                {chip.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-3 pl-2 text-xs text-slate-500 animate-pulse">
                <div className="w-9 h-9 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shadow-xs">
                  <IngredoLogo size={22} />
                </div>
                <span className="font-bold text-slate-700">Ingredo is thinking...</span>
              </div>
            )}

            {chatError && !loading && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="font-medium">{chatError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setChatError('')}
                  className="text-[11px] font-bold text-amber-800 hover:underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Floating Bottom Prompt Bar & Suggestions */}
      <div className="w-full max-w-4xl mx-auto px-4 sticky bottom-4 z-20 pointer-events-auto pb-2">
        <div className="w-full overflow-x-auto no-scrollbar scroll-smooth py-1 mb-2.5">
          <div className="flex items-center gap-2 px-1.5 w-max sm:mx-auto">
            {SUGGESTIONS.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(s.prompt)}
                className="motion-chip shrink-0 px-3 py-1.5 rounded-full bg-white/95 hover:bg-emerald-50/80 border border-slate-200/90 hover:border-emerald-300 text-[11px] font-semibold text-slate-700 hover:text-emerald-800 shadow-xs flex items-center gap-1.5 whitespace-nowrap backdrop-blur-md transition cursor-pointer"
              >
                <span className="text-xs">{s.icon}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {interimSpeech && (
          <div className="mb-2 p-2 px-3 bg-white/95 border border-emerald-400 rounded-2xl text-xs text-slate-700 font-semibold shadow-md flex items-center gap-2 animate-in fade-in">
            <Mic className="w-4 h-4 text-emerald-600 animate-pulse shrink-0" />
            <span className="text-slate-400 italic">Hearing:</span>
            <span className="truncate">{interimSpeech}</span>
          </div>
        )}

        {voiceError && (
          <div className="mb-2 p-2 px-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 font-semibold shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-1.5 truncate">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span className="truncate">{voiceError}</span>
            </div>
            <button onClick={() => setVoiceError('')} className="p-0.5 text-rose-400 hover:text-rose-600">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedImage && (
          <div className="mb-2 inline-flex items-center gap-2 p-1.5 bg-white border border-emerald-400 rounded-2xl shadow-md">
            <img src={selectedImage} alt="Attachment" className="h-12 w-12 object-cover rounded-xl" />
            <div className="text-left pr-2">
              <p className="text-[11px] font-bold text-slate-800">Food Image Ready</p>
              <p className="text-[9px] text-emerald-600 font-semibold">Will scan for recipe, cuts & timings</p>
            </div>
            <button
              onClick={handleClearImage}
              className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="bg-white rounded-full shadow-lg hover:shadow-xl border border-slate-200/80 p-1.5 pl-3 flex items-center gap-1.5 transition-all duration-200"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-slate-100 rounded-full transition"
            title="Upload food photo"
          >
            <ImageIcon className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={startCamera}
            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-slate-100 rounded-full transition hidden sm:block"
            title="Open camera"
          >
            <Camera className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`p-2 rounded-full transition ${
              voiceState === VOICE_STATES.LISTENING
                ? 'bg-rose-50 text-rose-600 ring-2 ring-rose-400 animate-pulse'
                : 'text-slate-400 hover:text-emerald-600 hover:bg-slate-100'
            }`}
            title="Speak into microphone"
          >
            {voiceState === VOICE_STATES.LISTENING ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            placeholder={
              selectedImage
                ? 'Ask a question or click send to scan...'
                : 'Ask anything, chat in Roman Urdu/English, or attach a photo...'
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-transparent border-none text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none px-1"
          />

          <button
            type="submit"
            disabled={(!input.trim() && !selectedImage) || loading}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-emerald-600 hover:text-white disabled:opacity-30 disabled:hover:bg-slate-100 disabled:hover:text-slate-400 text-slate-600 flex items-center justify-center transition-all flex-shrink-0"
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </form>
      </div>

      {/* Inline Visual / Action Photo Modal */}
      {visualPreview && (
        <div
          onClick={() => setVisualPreview(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-2xl p-5 text-slate-800 animate-in zoom-in-95"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                  {visualPreview.type === 'action' ? 'Step Action Photo' : 'Ingredient Photo'}
                </span>
                <h4 className="font-extrabold text-sm text-slate-900 mt-1 leading-snug">
                  {visualPreview.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setVisualPreview(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 aspect-video flex items-center justify-center">
              <img
                src={visualPreview.img}
                alt={visualPreview.title}
                className="w-full h-full object-cover block"
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
              <span className="truncate font-medium">Item: {visualPreview.query}</span>
              <button
                type="button"
                onClick={() => setVisualPreview(null)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer shrink-0"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Modal */}
      {showCameraModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fadeIn">
          <div className="relative w-full max-w-md bg-slate-900 rounded-3xl overflow-hidden border border-white/20 p-4 text-white">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-400" />
                <h4 className="font-extrabold text-sm">Food & Fridge Camera</h4>
              </div>
              <button onClick={stopCamera} className="p-1 rounded-lg bg-white/10 hover:bg-white/20">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black aspect-video relative flex items-center justify-center border border-white/10">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            </div>

            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={capturePhoto}
                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs rounded-2xl shadow-lg shadow-emerald-500/30 transition flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                Snap & Scan Dish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Classical Knife Cuts Modal */}
      {showKnifeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-in fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-2xl p-6 text-slate-800 animate-in zoom-in-95">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600">
                  <Scissors size={16} />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">Classical Vegetable Knife Cuts</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Standard culinary dimensions and chef uses</p>
                </div>
              </div>
              <button
                onClick={() => setShowKnifeModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {VEGETABLE_CUTS.map((cut, cIdx) => (
                <div key={cIdx} className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col justify-between">
                  <div>
                    <p className="font-extrabold text-slate-900 text-[12px]">{cut.name}</p>
                    <p className="text-[11px] text-emerald-700 font-bold mt-1 bg-emerald-50 px-2 py-0.5 rounded-md inline-block">
                      {cut.size}
                    </p>
                    <p className="text-[10px] text-slate-600 mt-2 font-medium">{cut.use}</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowKnifeModal(false);
                      handleSend(`Explain how to cut ${cut.name} step by step with knife grip technique.`);
                    }}
                    className="mt-3 text-[10px] font-bold text-teal-700 hover:text-teal-900 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Ask how to cut</span>
                    <ExternalLink size={10} />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowKnifeModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Close Reference
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Model Memory Modal */}
      {showMemoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-in fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-2xl p-6 text-slate-800 animate-in zoom-in-95 flex flex-col max-h-[85vh]">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                  <Brain size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base text-slate-900">Ingredo AI Core Memory</h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                      {memories.length} Facts Stored
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Saved preferences help tailor cooking suggestions across conversations.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowMemoryModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2.5 my-2 pr-1">
              {memories.length === 0 ? (
                <div className="text-center py-8 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <Brain size={28} className="mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-bold text-slate-600">No personal memories saved yet</p>
                  <p className="text-[10px] text-slate-400 mt-1 max-w-xs mx-auto">
                    Chat with Ingredo or add a custom preference below.
                  </p>
                </div>
              ) : (
                memories.map((mem) => (
                  <div
                    key={mem.id || mem.fact}
                    className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-200 transition group"
                  >
                    <div className="flex items-start gap-2.5 flex-1 pr-2">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md mt-0.5 shrink-0 bg-emerald-100 text-emerald-800">
                        {mem.category || 'Preference'}
                      </span>
                      <p className="text-xs font-semibold text-slate-800 leading-snug">{mem.fact}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteMemory(mem.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddMemory} className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <Plus size={12} className="text-emerald-600" />
                Add Custom Preference to AI Memory:
              </p>
              <div className="flex gap-2">
                <select
                  value={newMemoryCat}
                  onChange={(e) => setNewMemoryCat(e.target.value)}
                  className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-700 focus:outline-none focus:border-emerald-500"
                >
                  <option value="Preference">Preference</option>
                  <option value="Dietary">Dietary</option>
                  <option value="Allergy">Allergy</option>
                  <option value="Taste">Taste</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Identity">Identity</option>
                  <option value="Health">Health</option>
                  <option value="Custom">Custom</option>
                </select>
                <input
                  type="text"
                  placeholder="e.g. Prefers extra garlic, no beef..."
                  value={newMemoryFact}
                  onChange={(e) => setNewMemoryFact(e.target.value)}
                  className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 font-medium"
                />
                <button
                  type="submit"
                  disabled={!newMemoryFact.trim() || isSavingMemory}
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition disabled:opacity-40 cursor-pointer shrink-0"
                >
                  Save
                </button>
              </div>
            </form>

            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              {memories.length > 0 ? (
                <button
                  type="button"
                  onClick={handleResetMemories}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-800 transition cursor-pointer"
                >
                  Clear All Memories
                </button>
              ) : <div />}
              <button
                type="button"
                onClick={() => setShowMemoryModal(false)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Full Recipe Reader Modal */}
      {activeModalRecipe && (
        <ActiveRecipeModal
          isOpen={!!activeModalRecipe}
          onClose={() => setActiveModalRecipe(null)}
          recipe={activeModalRecipe}
          onStartCooking={onStartCooking}
        />
      )}
    </div>
  );
}