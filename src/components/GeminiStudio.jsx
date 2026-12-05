import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Camera,
  Image as ImageIcon,
  Send,
  Upload,
  X,
  Clock,
  Flame,
  ChefHat,
  Play,
  Volume2,
  Copy,
  CheckCircle2,
  ShoppingCart,
  RotateCcw,
  Zap
} from 'lucide-react';
import { api } from '../services/api';
import { speechService } from '../services/speechService';

const STARTER_PROMPTS = [
  '📸 Scan food photo & give step-by-step recipe with timings',
  'What can I cook with leftover rice, eggs, and tomatoes?',
  'Explain classical French knife cuts (Julienne, Brunoise, Chiffonade)',
  'My gravy turned out too salty, how can I fix it?'
];

export default function GeminiStudio({ onStartCooking, onAddToGrocery }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello Chef! I am **Ingredo AI**, your Gemini-powered culinary intelligence assistant.
      
You can chat with me naturally in English or Roman Urdu, or **upload/snap a photo of any food, dish, or raw ingredients**—I will instantly analyze it, identify the exact dish, provide a full chef-level recipe, and give you **precise step-by-step cooking timers**!`
    }
  ]);

  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState(null); // base64
  const [imageMime, setImageMime] = useState('image/jpeg');
  const [loading, setLoading] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const messagesEndRef = useRef(null);
  const streamRef = useRef(null);

  // Auto scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Handle file picker
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Live Webcam Camera capture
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
    } catch (err) {
      console.warn('Unable to access camera:', err);
      alert('Camera access denied or unavailable. You can use the file upload option instead.');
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

  // Send message or vision request
  const handleSend = async (customPrompt) => {
    const text = (customPrompt || input).trim();
    if (!text && !selectedImage) return;

    const userMsgId = 'msg_' + Date.now();
    const currentImg = selectedImage;
    const currentMime = imageMime;

    // Add user message to thread
    const userMsg = {
      id: userMsgId,
      role: 'user',
      text: text || 'Scan this food photo and provide complete recipe with timings.',
      image: currentImg
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSelectedImage(null);
    setLoading(true);

    try {
      const apiKey = localStorage.getItem('ingredo_gemini_key') || '';

      if (currentImg) {
        // Multimodal Vision Call
        const res = await api.ai.scanVision({
          imageBase64: currentImg,
          mimeType: currentMime,
          prompt: text,
          apiKey
        });

        if (res && res.analysis) {
          const analysis = res.analysis;
          setMessages(prev => [
            ...prev,
            {
              id: 'resp_' + Date.now(),
              role: 'assistant',
              isVisionResult: true,
              analysis: analysis
            }
          ]);
        }
      } else {
        // Multi-turn chat call
        const historyPayload = messages.map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          text: m.text || (m.analysis ? `Recipe for ${m.analysis.identifiedDish}` : '')
        }));

        const res = await api.ai.chat({
          message: text,
          history: historyPayload,
          apiKey
        });

        setMessages(prev => [
          ...prev,
          {
            id: 'resp_' + Date.now(),
            role: 'assistant',
            text: res.reply
          }
        ]);
      }
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: 'err_' + Date.now(),
          role: 'assistant',
          text: 'Chef, I encountered a communication hitch while analyzing your request. Please check your internet or try again!'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const convertAnalysisToRecipeObject = (analysis) => {
    return {
      id: analysis.id || 'scan_' + Date.now(),
      title: analysis.identifiedDish,
      cuisine: analysis.cuisine || 'Gourmet',
      category: analysis.category || 'Main Course',
      difficulty: analysis.difficulty || 'Medium',
      prepTime: analysis.prepTime || 15,
      cookTime: analysis.cookTime || 25,
      servings: analysis.servings || 4,
      calories: analysis.calories || 420,
      protein: analysis.protein || 30,
      carbs: analysis.carbs || 20,
      fat: analysis.fat || 15,
      image: analysis.scannedImage,
      description: analysis.description,
      ingredients: analysis.ingredients || [],
      instructions: analysis.instructions || [],
      chefProTip: analysis.chefProTip
    };
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] max-w-5xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-fadeIn">
      {/* Studio Header */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-slate-900 p-4 sm:p-5 text-white flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
            <Sparkles className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold text-base sm:text-lg tracking-tight">Ingredo AI Studio</h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-black text-[10px] uppercase tracking-wider">
                Multimodal Vision
              </span>
            </div>
            <p className="text-xs text-emerald-100 hidden sm:block">
              Conversational Chef AI & Food Image Scanner with Step Timings
            </p>
          </div>
        </div>

        <button
          onClick={() => setMessages([messages[0]])}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition"
          title="Reset Conversation"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">New Chat</span>
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-50/50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {/* Avatar */}
            {msg.role === 'assistant' && (
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <ChefHat className="w-5 h-5" />
              </div>
            )}

            {/* Bubble Content */}
            <div className={`max-w-[90%] sm:max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
              {/* If user attached an image */}
              {msg.image && (
                <div className="mb-2 max-w-xs rounded-2xl overflow-hidden border-2 border-emerald-500 shadow-md">
                  <img src={msg.image} alt="User upload" className="w-full h-auto object-cover max-h-56" />
                </div>
              )}

              {/* Text / Vision Card */}
              {msg.isVisionResult && msg.analysis ? (
                /* Vision Scanned Recipe Card */
                <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-md w-full space-y-5 animate-scaleUp">
                  {/* Dish Title & Confidence */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-extrabold uppercase">
                          Detected Dish
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          Confidence: {msg.analysis.confidence || '95%'}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                        {msg.analysis.identifiedDish}
                      </h3>
                      <p className="text-xs text-slate-500">{msg.analysis.cuisine} • {msg.analysis.category}</p>
                    </div>

                    {/* Quick Stats Pill */}
                    <div className="flex items-center gap-2 bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-100 text-xs">
                      <span className="flex items-center gap-1 font-bold text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        {msg.analysis.prepTime + msg.analysis.cookTime}m
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 font-bold text-slate-700">
                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                        {msg.analysis.calories} kcal
                      </span>
                    </div>
                  </div>

                  {/* Summary & Roman Urdu description */}
                  <p className="text-xs text-slate-700 leading-relaxed font-medium">
                    {msg.analysis.description}
                  </p>

                  {msg.analysis.romanUrduSummary && (
                    <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl text-xs text-emerald-900">
                      <strong>💡 Ingredo AI Scan Summary:</strong> {msg.analysis.romanUrduSummary}
                    </div>
                  )}

                  {/* Knife Skills Callout if present */}
                  {msg.analysis.knifeSkills && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-700 flex items-center gap-2">
                      <span className="text-base">🔪</span>
                      <span><strong>Recommended Knife Cuts:</strong> {msg.analysis.knifeSkills}</span>
                    </div>
                  )}

                  {/* Ingredients Breakdown */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                      Required Ingredients ({msg.analysis.ingredients ? msg.analysis.ingredients.length : 0})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {msg.analysis.ingredients && msg.analysis.ingredients.map((ing, idx) => (
                        <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">{ing.name}</span>
                          <span className="font-bold text-emerald-700">{ing.amount} {ing.unit}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Step-by-Step Technique with Exact Timers */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                      Step-by-Step Technique & Exact Timers
                    </h4>
                    <div className="space-y-3">
                      {msg.analysis.instructions && msg.analysis.instructions.map((inst, idx) => (
                        <div key={idx} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-3">
                          <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center flex-shrink-0">
                            {inst.step}
                          </div>
                          <div className="flex-1 text-xs">
                            <p className="font-semibold text-slate-800 leading-relaxed">{inst.text}</p>
                            {inst.tip && (
                              <p className="text-[11px] text-emerald-700 font-bold mt-1">💡 Chef Tip: {inst.tip}</p>
                            )}
                          </div>
                          {inst.timer > 0 && (
                            <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-extrabold flex items-center gap-1 flex-shrink-0">
                              <Clock className="w-3.5 h-3.5" />
                              {inst.timer}m
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Chef Pro Tip */}
                  {msg.analysis.chefProTip && (
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900">
                      <strong>🌟 Chef's Pro-Tip:</strong> {msg.analysis.chefProTip}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                    <button
                      onClick={() => onAddToGrocery(msg.analysis.ingredients || [])}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      Add to Grocery List
                    </button>

                    <button
                      onClick={() => onStartCooking(convertAnalysisToRecipeObject(msg.analysis))}
                      className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black rounded-xl shadow-lg shadow-emerald-600/25 transition flex items-center gap-2 active:scale-95"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Launch Hands-Free Cooking Mode
                    </button>
                  </div>
                </div>
              ) : (
                /* Regular Chat Bubble */
                <div
                  className={`p-4 rounded-3xl text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white font-medium rounded-tr-none shadow-md'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                  }`}
                >
                  {msg.text}
                </div>
              )}

              {/* Message Action Strip */}
              {msg.role === 'assistant' && !msg.isVisionResult && (
                <div className="flex items-center gap-2 mt-1.5 pl-2 text-slate-400">
                  <button
                    onClick={() => copyToClipboard(msg.text, msg.id)}
                    className="hover:text-slate-700 p-1 rounded transition"
                    title="Copy to clipboard"
                  >
                    {copiedId === msg.id ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    onClick={() => speechService.speak(msg.text)}
                    className="hover:text-slate-700 p-1 rounded transition"
                    title="Read aloud"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3 pl-2 text-xs text-slate-500 animate-pulse">
            <div className="w-8 h-8 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4 animate-spin" />
            </div>
            <span className="font-bold text-emerald-800">
              Ingredo AI is analyzing culinary vision & formulating recipe...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Starter Prompts (if chat is fresh) */}
      {messages.length <= 2 && !loading && (
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
          {STARTER_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSend(prompt)}
              className="px-3 py-1.5 bg-white border border-slate-200 hover:border-emerald-400 text-[11px] font-semibold text-slate-700 rounded-xl whitespace-nowrap transition shadow-sm"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Tray */}
      <div className="p-3 sm:p-4 bg-white border-t border-slate-200 space-y-2">
        {/* Selected Image Preview */}
        {selectedImage && (
          <div className="relative inline-block border-2 border-emerald-500 rounded-2xl overflow-hidden shadow-md">
            <img src={selectedImage} alt="Attachment" className="h-20 w-auto object-cover" />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-black/80 text-white rounded-full transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold">
              Ready to Scan
            </span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          {/* File Picker Button */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition"
            title="Upload food or ingredient photo"
          >
            <ImageIcon className="w-5 h-5 text-emerald-600" />
          </button>

          {/* Live Camera Button */}
          <button
            type="button"
            onClick={startCamera}
            className="p-2.5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition"
            title="Take photo with live camera"
          >
            <Camera className="w-5 h-5 text-teal-600" />
          </button>

          {/* Text Input */}
          <input
            type="text"
            placeholder={
              selectedImage
                ? 'Add notes (e.g. "Identify dish & step timings") or click Send to scan...'
                : 'Chat with Ingredo AI or attach a food photo to scan...'
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition"
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={(!input.trim() && !selectedImage) || loading}
            className="p-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-40 text-white rounded-2xl shadow-md transition active:scale-95 flex-shrink-0"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>

      {/* Live Webcam Modal */}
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
    </div>
  );
}
