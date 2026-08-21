// Advanced Voice Service with Anime Girl & Humanized Voice Personas, Web Audio Chime, and Chrome Auto-Resume Workarounds

export type VoicePersona = 'ANIME_GIRL' | 'SWEET_GIRL' | 'PRO_OPERATOR' | 'SYSTEM_AI';

export interface VoiceConfig {
  persona: VoicePersona;
  pitch: number;
  rate: number;
  volume: number;
  selectedVoiceName?: string;
  enableChime: boolean;
}

export class VoiceService {
  private isSpeaking = false;
  private recognition: any = null;
  private availableVoices: SpeechSynthesisVoice[] = [];
  private audioCtx: AudioContext | null = null;
  private resumeTimer: any = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private isUnlocked = false;

  public config: VoiceConfig = {
    persona: 'ANIME_GIRL',
    pitch: 1.42, // High, lively, cute anime girl pitch
    rate: 1.10,  // Clear, cheerful pace
    volume: 1.0,
    enableChime: true,
  };

  constructor() {
    this.initVoices();
    this.initSpeechRecognition();
    this.setupUnlockListeners();
  }

  // Setup global user gesture unlock for Web Audio & SpeechSynthesis
  private setupUnlockListeners() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      if (this.isUnlocked) return;
      this.isUnlocked = true;
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass && !this.audioCtx) {
          this.audioCtx = new AudioContextClass();
        }
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
          this.audioCtx.resume();
        }
        if ('speechSynthesis' in window) {
          window.speechSynthesis.resume();
          this.initVoices();
        }
      } catch (e) {
        console.warn('Unlock error:', e);
      }
    };

    window.addEventListener('click', unlock, { once: false, passive: true });
    window.addEventListener('touchstart', unlock, { once: false, passive: true });
    window.addEventListener('keydown', unlock, { once: false, passive: true });
  }

  private initVoices() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const updateVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices && voices.length > 0) {
          this.availableVoices = voices;
        }
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }

  private initSpeechRecognition() {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          this.recognition = new SpeechRecognition();
          this.recognition.continuous = false;
          this.recognition.interimResults = true;
          this.recognition.lang = 'en-IN';
        } catch (e) {
          console.warn('SpeechRecognition init error:', e);
        }
      }
    }
  }

  // Play a crisp, pleasant anime/emergency electronic chime using Web Audio API
  public async playChime(type: 'ALERT' | 'SUCCESS' | 'ANIME_CHIME' = 'ANIME_CHIME'): Promise<void> {
    if (!this.config.enableChime || typeof window === 'undefined') return;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!this.audioCtx) {
        this.audioCtx = new AudioContextClass();
      }

      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      const now = this.audioCtx.currentTime;

      if (type === 'ANIME_CHIME' || type === 'SUCCESS') {
        // High-pitched 4-tone pleasant anime arpeggio: E5 (659Hz) -> G#5 (830Hz) -> B5 (987Hz) -> E6 (1318Hz)
        const frequencies = [659.25, 830.61, 987.77, 1318.51];
        frequencies.forEach((freq, index) => {
          if (!this.audioCtx) return;
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + index * 0.07);

          gain.gain.setValueAtTime(0.14, now + index * 0.07);
          gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.07 + 0.3);

          osc.connect(gain);
          gain.connect(this.audioCtx.destination);

          osc.start(now + index * 0.07);
          osc.stop(now + index * 0.07 + 0.32);
        });
      } else if (type === 'ALERT') {
        // Dual-tone urgent alert chime: A5 -> F5
        [880, 698.46].forEach((freq, idx) => {
          if (!this.audioCtx) return;
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.12);

          gain.gain.setValueAtTime(0.18, now + idx * 0.12);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.4);

          osc.connect(gain);
          gain.connect(this.audioCtx.destination);

          osc.start(now + idx * 0.12);
          osc.stop(now + idx * 0.12 + 0.42);
        });
      }
    } catch (e) {
      console.warn('AudioContext error:', e);
    }
  }

  public setPersona(persona: VoicePersona) {
    this.config.persona = persona;
    switch (persona) {
      case 'ANIME_GIRL':
        this.config.pitch = 1.42; // High lively anime voice
        this.config.rate = 1.10;  // Energetic anime cadence
        break;
      case 'SWEET_GIRL':
        this.config.pitch = 1.25; // Gentle, warm natural human girl
        this.config.rate = 1.02;  // Soft, smooth cadence
        break;
      case 'PRO_OPERATOR':
        this.config.pitch = 1.10; // Professional female dispatcher
        this.config.rate = 0.98;  // Clear, authoritative
        break;
      case 'SYSTEM_AI':
        this.config.pitch = 1.0;
        this.config.rate = 1.0;
        break;
    }
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length > 0) {
        this.availableVoices = v;
      }
    }
    return this.availableVoices;
  }

  // Find best matching natural female voice
  public getBestVoice(): SpeechSynthesisVoice | null {
    const voices = this.getAvailableVoices();
    if (!voices || voices.length === 0) return null;

    if (this.config.selectedVoiceName) {
      const selected = voices.find((v) => v.name === this.config.selectedVoiceName);
      if (selected) return selected;
    }

    // High quality natural female voice priorities
    const femaleVoiceKeywords = [
      'natural', 'online', 'aria', 'jenny', 'samantha', 'victoria', 'karen', 'tessa',
      'moira', 'fiona', 'kyoko', 'veena', 'heera', 'zira', 'female', 'girl',
      'google us english', 'google uk english female', 'microsoft aria', 'microsoft zira'
    ];

    // Priority 1: High quality English natural female voice
    for (const kw of femaleVoiceKeywords) {
      const match = voices.find((v) =>
        v.name.toLowerCase().includes(kw) ||
        (v.lang.startsWith('en') && v.name.toLowerCase().includes(kw))
      );
      if (match) return match;
    }

    // Priority 2: Natural or non-male English voice
    const altMatch = voices.find((v) =>
      v.lang.startsWith('en') &&
      !v.name.toLowerCase().includes('male') &&
      !v.name.toLowerCase().includes('david') &&
      !v.name.toLowerCase().includes('george') &&
      !v.name.toLowerCase().includes('mark')
    );
    if (altMatch) return altMatch;

    // Priority 3: Any English voice
    const anyEn = voices.find((v) => v.lang.startsWith('en'));
    return anyEn || voices[0] || null;
  }

  public hasSpeechRecognitionSupport(): boolean {
    return typeof window !== 'undefined' && (!!(window as any).SpeechRecognition || !!(window as any).webkitSpeechRecognition);
  }

  public isVoiceSupported(): boolean {
    return typeof window !== 'undefined' && ('speechSynthesis' in window || this.hasSpeechRecognitionSupport());
  }

  public startListening(
    onResult: (transcript: string, isFinal: boolean) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!this.recognition) {
      this.initSpeechRecognition();
    }

    if (!this.recognition) {
      if (onError) onError(new Error('Speech recognition not supported in this browser environment.'));
      return () => {};
    }

    this.recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      const text = finalTranscript || interimTranscript;
      if (text) {
        onResult(text, !!finalTranscript);
      }
    };

    this.recognition.onerror = (event: any) => {
      console.warn('Speech recognition error event:', event.error);
      if (onError) onError(event.error);
    };

    try {
      this.recognition.start();
    } catch (e) {
      console.warn('Recognition already running or error starting:', e);
    }

    return () => {
      try {
        this.recognition.stop();
      } catch (e) {}
    };
  }

  public stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
    }
  }

  public async speakText(text: string, onEnd?: () => void): Promise<void> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return;
    }

    // Stop any existing speech and clear timers
    this.stopSpeaking();

    // Play chime sound first
    await this.playChime(this.config.persona === 'ANIME_GIRL' ? 'ANIME_CHIME' : 'ALERT');

    // Slight pause after chime for natural cadence
    await new Promise((r) => setTimeout(r, 260));

    // Ensure speech synthesis is unlocked and not paused
    try {
      window.speechSynthesis.resume();
    } catch (e) {}

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = this.config.pitch;
    utterance.rate = this.config.rate;
    utterance.volume = this.config.volume;

    const voice = this.getBestVoice();
    if (voice) {
      utterance.voice = voice;
    }

    // Chrome long speech bug workaround: periodical resume
    if (this.resumeTimer) clearInterval(this.resumeTimer);
    this.resumeTimer = setInterval(() => {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      } else {
        clearInterval(this.resumeTimer);
      }
    }, 4000);

    utterance.onend = () => {
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (this.resumeTimer) clearInterval(this.resumeTimer);
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      console.warn('Speech synthesis error:', e);
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (this.resumeTimer) clearInterval(this.resumeTimer);
      if (onEnd) onEnd();
    };

    this.isSpeaking = true;
    this.currentUtterance = utterance;

    try {
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech speak exception:', err);
      this.isSpeaking = false;
      if (onEnd) onEnd();
    }
  }

  public stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (this.resumeTimer) {
        clearInterval(this.resumeTimer);
        this.resumeTimer = null;
      }
    }
  }

  public getSpeakingState(): boolean {
    return this.isSpeaking;
  }

  public async requestGeminiVoiceScript(
    incident: any,
    assignedResources: string[],
    route: string[],
    isReplan = false
  ): Promise<string> {
    try {
      const res = await fetch('/api/gemini/voice-briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incident, assignedResources, route, isReplan }),
      });
      if (!res.ok) throw new Error('Voice briefing API failed');
      const data = await res.json();
      return data.script;
    } catch (e) {
      // Deterministic friendly anime/female emergency operator script fallback
      if (isReplan) {
        return `CERA Emergency Alert! Route update confirmed. Primary corridor was blocked. Safe detour active via ${route.join(' to ')}. Responders are approaching now!`;
      }
      return `Attention all campus stations! Critical incident detected at Vignan U-Block. Medical units, Security Team A, and Fire Response Team are dispatched. Please proceed calmly through the designated safe evacuation corridor. CERA system standing by!`;
    }
  }
}

export const voiceService = new VoiceService();
