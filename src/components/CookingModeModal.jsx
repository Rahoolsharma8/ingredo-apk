import React, { useState, useEffect, useCallback } from 'react';
import { X, Volume2, VolumeX, Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Award, Sparkles, ChefHat } from 'lucide-react';
import { speechService } from '../services/speechService';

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

export default function CookingModeModal({ recipe, isOpen, onClose }) {
  if (!isOpen || !recipe) return null;

  const instructions = recipe.instructions || [];
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [autoVoice, setAutoVoice] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Timer State
  const currentStep = instructions[currentStepIndex] || { step: 1, text: '', timer: 0 };
  const [timerSeconds, setTimerSeconds] = useState((currentStep.timer || 0) * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const stopAllSpeech = useCallback(() => {
    try {
      speechService.stop();
    } catch {}
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakSmartText = useCallback((rawText, onDone) => {
    const textToRead = String(rawText || '').trim();
    if (!textToRead) {
      onDone?.();
      return;
    }

    stopAllSpeech();

    const isRomanUrdu = detectRomanUrdu(textToRead);
    const cleaned = cleanTextForSpeech(textToRead, isRomanUrdu);
    if (!cleaned) {
      onDone?.();
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      synth.cancel();

      const voices = synth.getVoices();
      const selectedVoice = pickBestVoice(voices, isRomanUrdu);

      const chunks = cleaned
        .split(/(?<=[.!?।])\s+/)
        .map(s => s.trim())
        .filter(Boolean);

      if (!chunks.length) {
        onDone?.();
        return;
      }

      setIsSpeaking(true);
      let index = 0;

      const playChunk = () => {
        if (index >= chunks.length) {
          setIsSpeaking(false);
          onDone?.();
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
          playChunk();
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          onDone?.();
        };

        synth.speak(utterance);
      };

      playChunk();
    } else {
      setIsSpeaking(true);
      speechService.speak(
        cleaned,
        () => {
          setIsSpeaking(false);
          onDone?.();
        },
        isRomanUrdu ? 'ur-PK' : 'en-US'
      );
    }
  }, [stopAllSpeech]);

  const speakCurrentStep = useCallback(() => {
    if (!currentStep.text) return;
    const fullStepText = currentStep.tip
      ? `Step ${currentStep.step}. ${currentStep.text}. Chef tip: ${currentStep.tip}`
      : `Step ${currentStep.step}. ${currentStep.text}`;
    speakSmartText(fullStepText, () => setIsSpeaking(false));
  }, [currentStep, speakSmartText]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  // When step changes, update timer and optionally speak step
  useEffect(() => {
    stopAllSpeech();

    if (currentStep) {
      setTimerSeconds((currentStep.timer || 0) * 60);
      setIsTimerRunning(false);

      if (autoVoice && currentStep.text && !isCompleted) {
        speakCurrentStep();
      }
    }
  }, [currentStepIndex, isCompleted]);

  // Cleanup on unmount or close
  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, [stopAllSpeech]);

  // Timer interval
  useEffect(() => {
    let interval = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      playChime();
      speakSmartText("Timer finished! Move to the next step.");
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSeconds, speakSmartText]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'Escape') {
        stopAllSpeech();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStepIndex, instructions.length, stopAllSpeech, onClose]);

  const toggleSpeech = () => {
    if (isSpeaking) {
      stopAllSpeech();
    } else {
      speakCurrentStep();
    }
  };

  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      console.warn('Audio Context not available');
    }
  };

  const handleNext = () => {
    if (currentStepIndex < instructions.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      stopAllSpeech();
      setIsCompleted(true);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const formatTime = (totalSec) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col justify-between p-4 sm:p-8 text-white select-none animate-fadeIn">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4 max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest text-emerald-400 font-extrabold">Hands-Free Chef Mode</span>
            <h2 className="text-lg sm:text-xl font-extrabold text-white truncate max-w-md">{recipe.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Voice Auto Toggle */}
          <button
            onClick={() => {
              const nextAuto = !autoVoice;
              setAutoVoice(nextAuto);
              if (!nextAuto) {
                stopAllSpeech();
              } else if (currentStep.text && !isCompleted) {
                speakCurrentStep();
              }
            }}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
              autoVoice ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-white/5 border-white/10 text-slate-400'
            }`}
            title="Toggle automatic voice narration"
          >
            {autoVoice ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">Auto Voice: {autoVoice ? 'ON' : 'OFF'}</span>
          </button>

          {/* Close */}
          <button
            onClick={() => {
              stopAllSpeech();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Step Body */}
      <div className="max-w-4xl mx-auto w-full my-auto py-6">
        {isCompleted ? (
          /* Celebration View */
          <div className="bg-white/5 border border-emerald-500/30 rounded-3xl p-8 text-center backdrop-blur-xl animate-scaleUp">
            <div className="w-20 h-20 mx-auto mb-4 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-emerald-500/40">
              <Award className="w-10 h-10" />
            </div>
            <h3 className="text-3xl font-extrabold text-white">Bon Appétit!</h3>
            <p className="text-emerald-200 mt-2 max-w-md mx-auto text-sm leading-relaxed">
              You've successfully prepared <span className="font-bold text-white">{recipe.title}</span>! Take a photo of your culinary masterpiece and enjoy your meal.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  setIsCompleted(false);
                  setCurrentStepIndex(0);
                }}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
              >
                Cook Again
              </button>
              <button
                onClick={() => {
                  stopAllSpeech();
                  onClose();
                }}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold shadow-lg shadow-emerald-500/30 transition"
              >
                Done & Finish
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Step Progress Pills */}
            <div className="flex items-center justify-between text-xs text-emerald-400 font-bold tracking-wider">
              <span>STEP {currentStepIndex + 1} OF {instructions.length}</span>
              <span className="text-slate-400 font-normal">Use Left/Right arrows on keyboard</span>
            </div>

            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full transition-all duration-300"
                style={{ width: `${((currentStepIndex + 1) / instructions.length) * 100}%` }}
              ></div>
            </div>

            {/* Huge Step Card */}
            <div className="bg-white/10 border border-white/15 rounded-3xl p-6 sm:p-10 backdrop-blur-xl shadow-2xl relative">
              <div className="flex items-start justify-between gap-4">
                <span className="w-12 h-12 rounded-2xl bg-emerald-500 text-slate-950 font-black text-xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
                  {currentStep.step}
                </span>

                {/* Voice Speak button */}
                <button
                  onClick={toggleSpeech}
                  className={`p-3 rounded-2xl border transition flex items-center gap-2 ${
                    isSpeaking
                      ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse'
                      : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                  }`}
                  title="Read step aloud"
                >
                  {isSpeaking ? (
                    <VolumeX className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-emerald-400" />
                  )}
                  <span className="text-xs font-semibold">{isSpeaking ? 'Stop Speaking' : 'Read Aloud'}</span>
                </button>
              </div>

              <p className="text-xl sm:text-2xl md:text-3xl font-bold text-white mt-6 leading-relaxed tracking-tight">
                {currentStep.text}
              </p>

              {currentStep.tip && (
                <div className="mt-6 p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/30 flex items-center gap-3 text-emerald-200 text-sm">
                  <Sparkles className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <span><strong className="text-white">Chef Tip:</strong> {currentStep.tip}</span>
                </div>
              )}

              {/* Step Timer Widget if applicable */}
              {currentStep.timer > 0 && (
                <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Step Timer</span>
                    <p className="text-3xl sm:text-4xl font-mono font-black text-emerald-400 tracking-wider">
                      {formatTime(timerSeconds)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsTimerRunning(!isTimerRunning)}
                      className={`px-5 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition shadow-md ${
                        isTimerRunning
                          ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                          : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950'
                      }`}
                    >
                      {isTimerRunning ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                      <span>{isTimerRunning ? 'Pause Timer' : 'Start Timer'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setIsTimerRunning(false);
                        setTimerSeconds((currentStep.timer || 0) * 60);
                      }}
                      className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
                      title="Reset Timer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      {!isCompleted && (
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between border-t border-white/10 pt-4">
          <button
            onClick={handlePrev}
            disabled={currentStepIndex === 0}
            className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none text-white text-xs font-bold transition flex items-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous Step</span>
          </button>

          <button
            onClick={handleNext}
            className="px-7 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/30 transition flex items-center gap-2"
          >
            <span>{currentStepIndex === instructions.length - 1 ? 'Complete Recipe 🎉' : 'Next Step'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}