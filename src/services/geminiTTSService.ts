/**
 * CERA Gemini Text-to-Speech (TTS) Service
 * High-fidelity, mature, sweet, anime-inspired female AI emergency operator voice
 */

export const CERA_VOICE_NAME = 'Kore'; // Configurable: 'Kore', 'Aoede', 'Sulafat', 'Leda', 'Gacrux'

export interface TTSOptions {
  voice?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
  onInterrupted?: () => void;
}

export class GeminiTTSService {
  private audioCtx: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private isSpeaking = false;
  private isInterrupted = false;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private abortController: AbortController | null = null;

  constructor() {
    this.initAudioContext();
  }

  private initAudioContext() {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass && !this.audioCtx) {
        this.audioCtx = new AudioCtxClass({ sampleRate: 24000 });
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 256;
        this.gainNode = this.audioCtx.createGain();
        this.analyser.connect(this.gainNode);
        this.gainNode.connect(this.audioCtx.destination);
      }
    } catch (e) {
      console.warn('GeminiTTSService AudioContext init notice:', e);
    }
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  /**
   * Speak text using Gemini Server-Side TTS with graceful browser SpeechSynthesis fallback
   */
  public async speak(text: string, options: TTSOptions = {}): Promise<void> {
    this.stop(); // Stop any currently playing audio immediately
    this.isInterrupted = false;

    if (!text || text.trim().length === 0) return;

    this.initAudioContext();
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      try {
        await this.audioCtx.resume();
      } catch (e) {}
    }

    this.isSpeaking = true;
    if (options.onStart) options.onStart();

    this.abortController = new AbortController();

    try {
      // 1. Request server-side Gemini 3.1 Flash TTS
      const res = await fetch('/api/gemini/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceName: options.voice || CERA_VOICE_NAME,
        }),
        signal: this.abortController.signal,
      });

      if (this.isInterrupted) {
        this.isSpeaking = false;
        if (options.onInterrupted) options.onInterrupted();
        return;
      }

      if (res.ok) {
        const data = await res.json();
        if (data.audioBase64) {
          await this.playBase64Pcm(data.audioBase64, data.sampleRate || 24000, options);
          return;
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        this.isSpeaking = false;
        if (options.onInterrupted) options.onInterrupted();
        return;
      }
      console.warn('Server Gemini TTS failed, falling back to Web SpeechSynthesis:', err);
    }

    // 2. High Quality Browser Fallback if server TTS unavailable
    this.playSpeechSynthesisFallback(text, options);
  }

  /**
   * Decode raw PCM 16-bit little-endian or WAV audio and play smoothly through Web Audio API
   */
  private async playBase64Pcm(base64: string, sampleRate: number, options: TTSOptions): Promise<void> {
    if (!this.audioCtx || this.isInterrupted) {
      this.isSpeaking = false;
      return;
    }

    try {
      const binaryString = atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Check if it's RIFF / WAV container or raw 16-bit PCM
      let audioBuffer: AudioBuffer;
      const isWav =
        bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46; // "RIFF"

      if (isWav) {
        audioBuffer = await this.audioCtx.decodeAudioData(bytes.buffer.slice(0));
      } else {
        // Raw 16-bit signed integer linear PCM mono
        const int16Array = new Int16Array(
          bytes.buffer,
          bytes.byteOffset,
          bytes.byteLength / 2
        );
        const float32Array = new Float32Array(int16Array.length);
        for (let i = 0; i < int16Array.length; i++) {
          float32Array[i] = int16Array[i] / 32768.0;
        }

        audioBuffer = this.audioCtx.createBuffer(1, float32Array.length, sampleRate);
        audioBuffer.getChannelData(0).set(float32Array);
      }

      if (this.isInterrupted) {
        this.isSpeaking = false;
        return;
      }

      const source = this.audioCtx.createBufferSource();
      source.buffer = audioBuffer;

      if (this.analyser) {
        source.connect(this.analyser);
      } else if (this.audioCtx) {
        source.connect(this.audioCtx.destination);
      }

      this.currentSource = source;

      source.onended = () => {
        this.isSpeaking = false;
        this.currentSource = null;
        if (!this.isInterrupted && options.onEnd) {
          options.onEnd();
        }
      };

      source.start(0);
    } catch (e) {
      console.warn('Error playing audio buffer:', e);
      this.playSpeechSynthesisFallback('', options);
    }
  }

  private playSpeechSynthesisFallback(text: string, options: TTSOptions) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
      this.isSpeaking = false;
      if (options.onEnd) options.onEnd();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = 1.32; // Sweet, mature anime assistant pitch
      utterance.rate = 1.05;  // Clear, calm tempo
      utterance.volume = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(
        (v) =>
          v.name.toLowerCase().includes('samantha') ||
          v.name.toLowerCase().includes('victoria') ||
          v.name.toLowerCase().includes('karen') ||
          v.name.toLowerCase().includes('female') ||
          v.name.toLowerCase().includes('aria') ||
          v.name.toLowerCase().includes('natural')
      );
      if (femaleVoice) utterance.voice = femaleVoice;

      utterance.onend = () => {
        this.isSpeaking = false;
        if (!this.isInterrupted && options.onEnd) options.onEnd();
      };

      utterance.onerror = (e) => {
        console.warn('SpeechSynthesis error:', e);
        this.isSpeaking = false;
        if (options.onError) options.onError(e);
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      this.isSpeaking = false;
      if (options.onEnd) options.onEnd();
    }
  }

  /**
   * Stop / Interrupt voice immediately
   */
  public stop() {
    this.isInterrupted = true;
    this.isSpeaking = false;

    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    if (this.currentSource) {
      try {
        this.currentSource.stop();
        this.currentSource.disconnect();
      } catch (e) {}
      this.currentSource = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
  }
}

export const geminiTTSService = new GeminiTTSService();
