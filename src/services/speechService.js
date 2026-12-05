/**
 * Ingredo AI Speech Service
 * High-performance Multimodal Web Speech API Integration
 * Features:
 * - Continuous STT with interim and final transcript accumulation
 * - Language selection: English (en-US) & Urdu / Roman Urdu (ur-PK)
 * - Markdown-stripping TTS for clean vocalization
 * - Voice Lifecycle States: IDLE, LISTENING, PROCESSING, SPEAKING, ERROR
 * - Auto-cleanup to eliminate stuck microphone and audio overlaps
 */

export const VOICE_STATES = {
  IDLE: 'IDLE',
  LISTENING: 'LISTENING',
  PROCESSING: 'PROCESSING',
  SPEAKING: 'SPEAKING',
  ERROR: 'ERROR'
};

/**
 * Strips markdown formatting, code blocks, bullet points and symbols
 * so SpeechSynthesis speaks smooth natural prose.
 */
export function stripMarkdownForSpeech(text) {
  if (!text) return '';
  return text
    .replace(/```[\s\S]*?```/g, '') // remove multi-line code blocks
    .replace(/`([^`]+)`/g, '$1') // inline code
    .replace(/!\[.*?\]\(.*?\)/g, '') // images
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // markdown links
    .replace(/#{1,6}\s+/g, '') // headers
    .replace(/(\*\*|__)(.*?)\1/g, '$2') // bold
    .replace(/(\*|_)(.*?)\1/g, '$2') // italics
    .replace(/~~(.*?)~~/g, '$1') // strikethrough
    .replace(/^\s*[-*+]\s+/gm, '') // list bullets
    .replace(/^\s*\d+\.\s+/gm, '') // numbered items
    .replace(/^\s*>\s+/gm, '') // blockquotes
    .replace(/[💡👨‍🍳👑🍽️⚡🍨☕🌶️🍕🍔🌯🍝🍗🍲🍛🔥🐟🥣🔪👉]/g, '') // culinary emojis
    .replace(/[*_#~|\\{}[\]()]/g, '') // remaining brackets/symbols
    .replace(/\s*\n+\s*/g, '. ') // convert line breaks to sentence pauses
    .replace(/\.{2,}/g, '.') // collapse dots
    .replace(/\s+/g, ' ')
    .trim();
}

class SpeechService {
  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.recognition = null;
    this.state = VOICE_STATES.IDLE;
    this.stateListeners = new Set();
    this.preferredLanguage = 'en-US';
    this.voices = [];

    // Preload available voices
    if (this.synth) {
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  loadVoices() {
    if (!this.synth) return;
    this.voices = this.synth.getVoices() || [];
  }

  // State Management
  setState(newState) {
    if (this.state !== newState) {
      this.state = newState;
      this.stateListeners.forEach(listener => {
        try {
          listener(this.state);
        } catch (e) {
          console.warn('Speech listener error:', e);
        }
      });
    }
  }

  subscribeState(listener) {
    this.stateListeners.add(listener);
    listener(this.state);
    return () => this.stateListeners.delete(listener);
  }

  getState() {
    return this.state;
  }

  // ==========================================
  // TEXT-TO-SPEECH (TTS) ENGINE
  // ==========================================

  speak(text, onEnd, lang = 'en-US') {
    if (!this.synth) {
      console.warn('SpeechSynthesis is not supported in this browser.');
      if (onEnd) onEnd();
      return;
    }

    // Cancel any ongoing speech or recognition to avoid audio collisions
    this.stop();

    const cleanText = stripMarkdownForSpeech(text);
    if (!cleanText) {
      if (onEnd) onEnd();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    utterance.lang = lang;

    // Pick most natural voice for requested language
    if (this.voices.length === 0) this.loadVoices();
    const voice = this.voices.find(v =>
      v.lang.startsWith(lang.substring(0, 2)) &&
      (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Microsoft') || v.name.includes('Chef'))
    ) || this.voices.find(v => v.lang.startsWith('en'));

    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => {
      this.setState(VOICE_STATES.SPEAKING);
    };

    utterance.onend = () => {
      this.setState(VOICE_STATES.IDLE);
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      console.warn('TTS error:', e);
      this.setState(VOICE_STATES.IDLE);
      if (onEnd) onEnd();
    };

    this.synth.speak(utterance);
  }

  pause() {
    if (this.synth && this.synth.speaking) {
      this.synth.pause();
    }
  }

  resume() {
    if (this.synth && this.synth.paused) {
      this.synth.resume();
    }
  }

  stop() {
    if (this.synth) {
      this.synth.cancel();
    }
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        // Ignored
      }
      this.recognition = null;
    }
    this.setState(VOICE_STATES.IDLE);
  }

  // ==========================================
  // SPEECH-TO-TEXT (STT) ENGINE
  // ==========================================

  startListening(onFinalOrLegacy, onError, options = {}) {
    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;

    if (!SpeechRecognition) {
      const err = 'Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.';
      this.setState(VOICE_STATES.ERROR);
      if (onError) onError(err);
      return null;
    }

    // Stop ongoing speech before listening
    if (this.synth) {
      this.synth.cancel();
    }

    // Stop any existing recognition instance to avoid stuck state
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch (e) {}
      this.recognition = null;
    }

    const recognition = new SpeechRecognition();
    const lang = options.lang || this.preferredLanguage || 'en-US';
    recognition.lang = lang;
    recognition.continuous = options.continuous !== undefined ? options.continuous : true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalTranscript = '';
    let hasResult = false;

    recognition.onstart = () => {
      this.setState(VOICE_STATES.LISTENING);
    };

    recognition.onresult = (event) => {
      hasResult = true;
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        const text = item[0].transcript;
        if (item.isFinal) {
          finalTranscript += (finalTranscript ? ' ' : '') + text;
        } else {
          interimTranscript += text;
        }
      }

      if (options.onInterim) {
        options.onInterim(interimTranscript, finalTranscript);
      }

      // If user stopped or final result ready in non-continuous mode
      if (finalTranscript && !recognition.continuous) {
        if (typeof onFinalOrLegacy === 'function') {
          onFinalOrLegacy(finalTranscript.trim());
        }
      }
    };

    recognition.onerror = (event) => {
      console.warn('SpeechRecognition error:', event.error);
      let userFriendlyError = 'Speech recognition encountered an issue.';

      if (event.error === 'not-allowed') {
        userFriendlyError = 'Microphone access was denied. Please allow microphone permissions in your browser.';
      } else if (event.error === 'no-speech') {
        userFriendlyError = 'No speech detected. Please speak clearly into the microphone.';
      } else if (event.error === 'audio-capture') {
        userFriendlyError = 'Microphone hardware unavailable or disconnected.';
      } else if (event.error === 'network') {
        userFriendlyError = 'Network error occurred during speech transcription.';
      }

      this.setState(VOICE_STATES.ERROR);
      if (onError) onError(userFriendlyError, event.error);
    };

    recognition.onend = () => {
      this.setState(VOICE_STATES.IDLE);
      this.recognition = null;

      // Provide whatever final transcript was accumulated
      if (finalTranscript && typeof onFinalOrLegacy === 'function') {
        onFinalOrLegacy(finalTranscript.trim());
      } else if (!hasResult && typeof onFinalOrLegacy === 'function') {
        onFinalOrLegacy('');
      }
    };

    try {
      recognition.start();
      this.recognition = recognition;
      return recognition;
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      this.setState(VOICE_STATES.ERROR);
      if (onError) onError('Could not initialize microphone.', err.message);
      return null;
    }
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
      this.recognition = null;
    }
    this.setState(VOICE_STATES.IDLE);
  }
}

export const speechService = new SpeechService();
