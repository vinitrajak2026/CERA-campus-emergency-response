/**
 * CERA Gemini Live API Real-Time Voice Streaming Service
 * Handles microphone capture (16kHz PCM), multi-device enumeration,
 * precise hardware error diagnosis (distinguishing permission from device errors),
 * real-time user interruption, multilingual understanding (EN/HI/Hinglish),
 * and direct automatic pipeline to the CERA Multi-Agent Orchestrator.
 */

import { geminiTTSService, CERA_VOICE_NAME } from './geminiTTSService';

export type LiveVoiceStatus =
  | 'MICROPHONE READY'
  | 'LISTENING'
  | 'PROCESSING'
  | 'CERA SPEAKING'
  | 'INTERRUPTED'
  | 'ERROR';

export type MicErrorType =
  | 'PERMISSION_DENIED'       // NotAllowedError, PermissionDeniedError
  | 'HARDWARE_NOT_FOUND'      // NotFoundError, DevicesNotFoundError
  | 'DEVICE_IN_USE'           // NotReadableError, TrackStartError
  | 'OVERCONSTRAINED'         // OverconstrainedError, ConstraintNotSatisfiedError
  | 'INSECURE_CONTEXT'        // window.isSecureContext === false & not localhost
  | 'SECURITY_ERROR'          // SecurityError
  | 'ABORT_ERROR'             // AbortError
  | 'TYPE_ERROR'              // TypeError
  | 'NO_AUDIO_TRACKS'         // stream returned without active audio track
  | 'GEMINI_CONNECTION_ERROR' // Gemini Live API failed (distinct from mic)
  | 'UNKNOWN';

export interface AudioInputDevice {
  deviceId: string;
  label: string;
  groupId?: string;
}

export interface DetailedVoiceError {
  type: MicErrorType;
  name: string;
  message: string;
  suggestion: string;
  timestamp: string;
}

export interface LiveVoiceCallbacks {
  onStatusChange?: (status: LiveVoiceStatus, message?: string) => void;
  onUserTranscript?: (transcript: string, isFinal: boolean) => void;
  onCeraTranscript?: (text: string) => void;
  onAudioLevel?: (inputLevel: number) => void; // 0 to 1
  onIncidentReported?: (text: string) => void;
  onInterrupted?: () => void;
  onError?: (error: DetailedVoiceError) => void;
  onDevicesUpdated?: (devices: AudioInputDevice[]) => void;
  onGeminiLiveStatus?: (status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR' | 'FALLBACK') => void;
}

export class GeminiLiveService {
  private status: LiveVoiceStatus = 'MICROPHONE READY';
  private mediaStream: MediaStream | null = null;
  private inputAudioCtx: AudioContext | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private mediaSource: MediaStreamAudioSourceNode | null = null;
  private ws: WebSocket | null = null;
  private isListening = false;
  private isProcessing = false;
  private currentTranscript = '';
  private silenceTimer: any = null;
  private callbacks: LiveVoiceCallbacks = {};
  private availableDevices: AudioInputDevice[] = [];
  private selectedDeviceId: string = '';
  private speechRecognitionFallback: any = null;
  private lastSpeechTimestamp = 0;
  private lastError: DetailedVoiceError | null = null;
  private isGeminiLiveConnected = false;
  private deviceChangeCleanup: (() => void) | null = null;

  constructor() {
    this.initDeviceMonitoring();
  }

  public getStatus(): LiveVoiceStatus {
    return this.status;
  }

  public isCurrentlyListening(): boolean {
    return this.isListening;
  }

  public getLastError(): DetailedVoiceError | null {
    return this.lastError;
  }

  public getAvailableDevices(): AudioInputDevice[] {
    return this.availableDevices;
  }

  public getSelectedDeviceId(): string {
    return this.selectedDeviceId;
  }

  public setSelectedDeviceId(deviceId: string) {
    this.selectedDeviceId = deviceId;
  }

  public isLiveConnected(): boolean {
    return this.isGeminiLiveConnected;
  }

  private setStatus(newStatus: LiveVoiceStatus, message?: string) {
    this.status = newStatus;
    if (this.callbacks.onStatusChange) {
      this.callbacks.onStatusChange(newStatus, message);
    }
  }

  /**
   * Enumerate audio input hardware devices
   */
  public async enumerateDevices(): Promise<AudioInputDevice[]> {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return [];
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices
        .filter((d) => d.kind === 'audioinput')
        .map((d, index) => ({
          deviceId: d.deviceId,
          label: d.label || `Microphone ${index + 1} (${d.deviceId.slice(0, 8)}...)`,
          groupId: d.groupId,
        }));

      this.availableDevices = audioInputs;
      if (audioInputs.length > 0 && !this.selectedDeviceId) {
        this.selectedDeviceId = audioInputs[0].deviceId;
      }

      if (this.callbacks.onDevicesUpdated) {
        this.callbacks.onDevicesUpdated(audioInputs);
      }
      return audioInputs;
    } catch (e) {
      console.warn('Microphone device enumeration notice:', e);
      return [];
    }
  }

  private initDeviceMonitoring() {
    if (typeof window === 'undefined' || !navigator.mediaDevices) return;

    this.enumerateDevices();

    const onDeviceChange = () => {
      this.enumerateDevices();
    };

    if (navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', onDeviceChange);
      this.deviceChangeCleanup = () => {
        navigator.mediaDevices.removeEventListener('devicechange', onDeviceChange);
      };
    }
  }

  /**
   * Diagnose real microphone errors instead of misclassifying everything as a permission error
   */
  private diagnoseMicError(err: any): DetailedVoiceError {
    const errName = err?.name || '';
    const errMsg = err?.message || String(err);
    const time = new Date().toLocaleTimeString();

    console.error('Microphone initialization diagnostic log:', {
      name: errName,
      message: errMsg,
      secureContext: typeof window !== 'undefined' ? window.isSecureContext : 'N/A',
      location: typeof window !== 'undefined' ? window.location.href : 'N/A',
    });

    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
      return {
        type: 'PERMISSION_DENIED',
        name: errName,
        message: 'Microphone access was denied in browser permissions.',
        suggestion:
          'Click the lock/settings icon in your Chrome address bar, allow Microphone for this site, and reload.',
        timestamp: time,
      };
    }

    if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
      return {
        type: 'HARDWARE_NOT_FOUND',
        name: errName,
        message: 'No microphone device was detected on your computer or headset.',
        suggestion:
          'Please plug in a USB microphone, headset, or enable your built-in microphone in OS sound settings.',
        timestamp: time,
      };
    }

    if (errName === 'NotReadableError' || errName === 'TrackStartError') {
      return {
        type: 'DEVICE_IN_USE',
        name: errName,
        message: 'The microphone is already in use by another app or locked by OS.',
        suggestion:
          'Close other video/audio calling tabs (Zoom, Teams, Meet) and retry.',
        timestamp: time,
      };
    }

    if (errName === 'OverconstrainedError' || errName === 'ConstraintNotSatisfiedError') {
      return {
        type: 'OVERCONSTRAINED',
        name: errName,
        message: 'Requested microphone device constraints cannot be satisfied.',
        suggestion:
          'Select the default microphone from the dropdown or reconnect your audio hardware.',
        timestamp: time,
      };
    }

    if (errName === 'SecurityError') {
      return {
        type: 'SECURITY_ERROR',
        name: errName,
        message: 'Microphone access is blocked by the browser security context.',
        suggestion:
          'Ensure the app is running over HTTPS or on localhost/127.0.0.1.',
        timestamp: time,
      };
    }

    if (errName === 'AbortError') {
      return {
        type: 'ABORT_ERROR',
        name: errName,
        message: 'Microphone access request was cancelled or aborted.',
        suggestion: 'Click START VOICE again to initiate recording.',
        timestamp: time,
      };
    }

    if (errName === 'TypeError') {
      return {
        type: 'TYPE_ERROR',
        name: errName,
        message: 'Invalid microphone audio constraint parameters.',
        suggestion: 'Switching to default system audio inputs.',
        timestamp: time,
      };
    }

    return {
      type: 'UNKNOWN',
      name: errName || 'UnknownError',
      message: `Unable to start microphone: ${errMsg || 'Check device connection'}`,
      suggestion: 'Verify your microphone connection and browser settings, then click Try Again.',
      timestamp: time,
    };
  }

  /**
   * Request microphone stream with smart fallback and initialize real audio capture
   */
  public async startVoiceSession(callbacks: LiveVoiceCallbacks): Promise<boolean> {
    this.callbacks = callbacks;
    this.currentTranscript = '';
    this.lastError = null;

    // 1. Check browser mediaDevices support
    if (typeof window === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const err: DetailedVoiceError = {
        type: 'UNKNOWN',
        name: 'BrowserUnsupported',
        message: 'Browser does not support mediaDevices.getUserMedia.',
        suggestion: 'Please open this application in a modern version of Google Chrome, Edge, or Firefox.',
        timestamp: new Date().toLocaleTimeString(),
      };
      this.lastError = err;
      this.setStatus('ERROR', err.message);
      if (this.callbacks.onError) this.callbacks.onError(err);
      return false;
    }

    // 2. Check secure context (HTTPS / localhost)
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      const err: DetailedVoiceError = {
        type: 'INSECURE_CONTEXT',
        name: 'InsecureContext',
        message: 'Microphone access requires a secure browser context (HTTPS or localhost).',
        suggestion: 'Access the application via HTTPS or through localhost:3000.',
        timestamp: new Date().toLocaleTimeString(),
      };
      this.lastError = err;
      this.setStatus('ERROR', err.message);
      if (this.callbacks.onError) this.callbacks.onError(err);
      return false;
    }

    // 3. Capture real hardware microphone stream
    try {
      // Build constraints - avoid overconstraining sampleRate in getUserMedia
      const constraints: MediaStreamConstraints = {
        audio: this.selectedDeviceId
          ? {
              deviceId: { exact: this.selectedDeviceId },
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            }
          : {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
      };

      try {
        this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (firstErr: any) {
        // If deviceId exact constraint failed, fallback to basic audio
        if (firstErr.name === 'OverconstrainedError' || firstErr.name === 'NotFoundError') {
          console.warn('Specific device constraint failed, falling back to general audio: true');
          this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw firstErr;
        }
      }

      // Verify active audio track
      const audioTracks = this.mediaStream.getAudioTracks();
      if (!audioTracks || audioTracks.length === 0 || !audioTracks[0].enabled) {
        throw { name: 'NoAudioTracks', message: 'No active audio track received from microphone.' };
      }

      console.log('✓ Microphone successfully acquired:', audioTracks[0].label || 'Default Microphone');

      // Refresh devices with actual hardware labels now that permission is granted
      await this.enumerateDevices();
    } catch (rawErr: any) {
      const diag = this.diagnoseMicError(rawErr);
      this.lastError = diag;
      this.setStatus('ERROR', diag.message);
      if (this.callbacks.onError) this.callbacks.onError(diag);
      return false;
    }

    // 4. Initialize Web Audio API graph
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.inputAudioCtx = new AudioCtxClass();

      if (this.inputAudioCtx.state === 'suspended') {
        await this.inputAudioCtx.resume();
      }

      this.mediaSource = this.inputAudioCtx.createMediaStreamSource(this.mediaStream);

      // ScriptProcessorNode for real-time audio chunk processing & RMS energy calculation
      this.scriptProcessor = this.inputAudioCtx.createScriptProcessor(4096, 1, 1);

      const sourceSampleRate = this.inputAudioCtx.sampleRate;

      this.scriptProcessor.onaudioprocess = (e) => {
        if (!this.isListening) return;

        const inputChannel = e.inputBuffer.getChannelData(0);

        // Calculate Root Mean Square (RMS) audio level for live visualizer
        let sumSquares = 0;
        for (let i = 0; i < inputChannel.length; i++) {
          sumSquares += inputChannel[i] * inputChannel[i];
        }
        const rms = Math.sqrt(sumSquares / inputChannel.length);
        const normalizedLevel = Math.min(1, rms * 5.0);

        if (this.callbacks.onAudioLevel) {
          this.callbacks.onAudioLevel(normalizedLevel);
        }

        // Real-time interruption detection: if user speaks while CERA is playing audio
        if (rms > 0.042) {
          this.lastSpeechTimestamp = Date.now();
          if (geminiTTSService.getIsSpeaking()) {
            this.handleUserInterruption();
          }
        }

        // Resample inputChannel to 16,000 Hz Linear PCM for Gemini Live
        const pcm16k = this.downsampleTo16k(inputChannel, sourceSampleRate);
        const pcmBase64 = this.floatTo16BitPCMBase64(pcm16k);

        // Send to Live WebSocket if open
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ audio: pcmBase64 }));
        }
      };

      this.mediaSource.connect(this.scriptProcessor);
      this.scriptProcessor.connect(this.inputAudioCtx.destination);
    } catch (e) {
      console.warn('Web Audio capture setup notice:', e);
    }

    // 5. Connect to Gemini Live API WebSocket (or fallback)
    this.connectLiveWebSocket();

    // 6. Connect SpeechRecognition for instant local transcript display & seamless multilinguality
    this.initSpeechRecognitionEngine();

    this.isListening = true;
    this.setStatus('LISTENING', 'Microphone active. Listening for emergency report...');
    return true;
  }

  /**
   * Resample Float32 audio to 16,000 Hz
   */
  private downsampleTo16k(buffer: Float32Array, sourceRate: number): Float32Array {
    if (sourceRate === 16000) return buffer;
    const ratio = sourceRate / 16000;
    const newLength = Math.round(buffer.length / ratio);
    const result = new Float32Array(newLength);
    let offsetResult = 0;
    let offsetBuffer = 0;
    while (offsetResult < result.length) {
      const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
      let accum = 0;
      let count = 0;
      for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
        accum += buffer[i];
        count++;
      }
      result[offsetResult] = count > 0 ? accum / count : 0;
      offsetResult++;
      offsetBuffer = nextOffsetBuffer;
    }
    return result;
  }

  /**
   * Handle user speaking while CERA is speaking (Immediate Interruption)
   */
  public handleUserInterruption() {
    geminiTTSService.stop();
    this.setStatus('INTERRUPTED', 'User speaking... Interrupted CERA output.');
    if (this.callbacks.onInterrupted) {
      this.callbacks.onInterrupted();
    }

    // Send interruption packet to server
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ interrupt: true }));
      } catch (e) {}
    }

    setTimeout(() => {
      if (this.isListening) {
        this.setStatus('LISTENING', 'Listening for your command...');
      }
    }, 350);
  }

  /**
   * Connect to Gemini Live API WebSocket endpoint
   */
  private connectLiveWebSocket() {
    if (typeof window === 'undefined') return;

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live`;

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.isGeminiLiveConnected = true;
        if (this.callbacks.onGeminiLiveStatus) {
          this.callbacks.onGeminiLiveStatus('CONNECTED');
        }

        // Send initialization payload
        this.ws?.send(
          JSON.stringify({
            setup: {
              voice: CERA_VOICE_NAME,
              model: 'gemini-3.1-flash-live-preview',
            },
          })
        );
      };

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          // 1. Live transcription from Gemini Live
          if (msg.userTranscript) {
            this.currentTranscript = msg.userTranscript;
            if (this.callbacks.onUserTranscript) {
              this.callbacks.onUserTranscript(msg.userTranscript, !!msg.isFinal);
            }
            if (msg.isFinal) {
              this.processFinalUserSpeech(msg.userTranscript);
            }
          }

          // 2. Gemini Live Audio Response
          if (msg.audio) {
            this.setStatus('CERA SPEAKING', 'CERA speaking response...');
          }

          // 3. Gemini Live Text Response
          if (msg.ceraText) {
            if (this.callbacks.onCeraTranscript) {
              this.callbacks.onCeraTranscript(msg.ceraText);
            }
          }

          // 4. Server detected interruption
          if (msg.interrupted) {
            this.handleUserInterruption();
          }
        } catch (err) {
          console.warn('Live WS message parsing notice:', err);
        }
      };

      this.ws.onerror = (e) => {
        console.warn('Gemini Live WS unreachable, voice engine running with Gemini Cloud Fallback:', e);
        this.isGeminiLiveConnected = false;
        if (this.callbacks.onGeminiLiveStatus) {
          this.callbacks.onGeminiLiveStatus('FALLBACK');
        }
      };

      this.ws.onclose = () => {
        this.isGeminiLiveConnected = false;
      };
    } catch (e) {
      console.warn('Failed to establish Live WS connection:', e);
      this.isGeminiLiveConnected = false;
      if (this.callbacks.onGeminiLiveStatus) {
        this.callbacks.onGeminiLiveStatus('FALLBACK');
      }
    }
  }

  /**
   * Browser SpeechRecognition Engine (Multilingual EN / HI / Hinglish)
   */
  private initSpeechRecognitionEngine() {
    if (typeof window === 'undefined') return;

    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRec) return;

    try {
      this.speechRecognitionFallback = new SpeechRec();
      this.speechRecognitionFallback.continuous = true;
      this.speechRecognitionFallback.interimResults = true;
      this.speechRecognitionFallback.lang = 'en-IN'; // Supports English, Hindi & Hinglish

      this.speechRecognitionFallback.onresult = (event: any) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcript;
          } else {
            interim += transcript;
          }
        }

        const fullText = (final || interim).trim();
        if (fullText) {
          this.currentTranscript = fullText;
          if (this.callbacks.onUserTranscript) {
            this.callbacks.onUserTranscript(fullText, !!final);
          }

          // Automatic submission after pause in speech
          if (this.silenceTimer) clearTimeout(this.silenceTimer);
          this.silenceTimer = setTimeout(() => {
            if (this.currentTranscript && this.currentTranscript.length > 2) {
              this.processFinalUserSpeech(this.currentTranscript);
            }
          }, 1600);
        }
      };

      this.speechRecognitionFallback.onerror = (event: any) => {
        if (event.error !== 'no-speech') {
          console.warn('SpeechRecognition engine notice:', event.error);
        }
      };

      this.speechRecognitionFallback.start();
    } catch (e) {
      console.warn('SpeechRecognition start notice:', e);
    }
  }

  /**
   * Process final detected user speech and route directly to CERA Multi-Agent Orchestrator
   */
  public processFinalUserSpeech(transcript: string) {
    const text = (transcript || this.currentTranscript).trim();
    if (!text || this.isProcessing) return;

    this.isProcessing = true;
    this.setStatus('PROCESSING', 'Dispatching voice command to CERA Orchestrator...');

    if (this.callbacks.onIncidentReported) {
      this.callbacks.onIncidentReported(text);
    }

    setTimeout(() => {
      this.isProcessing = false;
      if (this.isListening) {
        this.setStatus('LISTENING', 'Listening for further instructions...');
      }
    }, 1200);
  }

  /**
   * Trigger Voice Demo Walkthrough
   */
  public async triggerVoiceDemo(onReadyToSpeak?: () => void): Promise<void> {
    const greeting =
      "Hi, I'm CERA, your Campus Emergency Response Assistant for VFSTR Vadlamudi. Please describe the emergency.";

    this.setStatus('CERA SPEAKING', 'CERA introducing emergency voice portal...');
    if (this.callbacks.onCeraTranscript) {
      this.callbacks.onCeraTranscript(greeting);
    }

    await geminiTTSService.speak(greeting, {
      onEnd: async () => {
        const started = await this.startVoiceSession(this.callbacks);
        if (started && onReadyToSpeak) {
          onReadyToSpeak();
        }
      },
    });
  }

  /**
   * Stop voice session & release media hardware cleanly
   */
  public stopVoiceSession() {
    this.isListening = false;
    this.isProcessing = false;

    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }

    if (this.speechRecognitionFallback) {
      try {
        this.speechRecognitionFallback.stop();
      } catch (e) {}
      this.speechRecognitionFallback = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }

    if (this.mediaSource) {
      this.mediaSource.disconnect();
      this.mediaSource = null;
    }

    if (this.inputAudioCtx && this.inputAudioCtx.state !== 'closed') {
      try {
        this.inputAudioCtx.close();
      } catch (e) {}
      this.inputAudioCtx = null;
    }

    if (this.ws) {
      try {
        this.ws.close();
      } catch (e) {}
      this.ws = null;
    }

    geminiTTSService.stop();
    this.setStatus('MICROPHONE READY', 'Microphone standby.');
  }

  /**
   * Helper: Float32Array to 16-bit Linear PCM Base64 string
   */
  private floatTo16BitPCMBase64(input: Float32Array): string {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < input.length; i++) {
      let s = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
}

export const geminiLiveService = new GeminiLiveService();
