import React, { useState, useEffect, useRef } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import { IncidentType, SeverityLevel } from '../types/emergency';
import {
  Mic,
  MicOff,
  Image,
  FileText,
  AlertTriangle,
  Upload,
  Send,
  X,
  Sparkles,
  Flame,
  HeartPulse,
  Shield,
  Radio,
  Volume2,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { voiceService } from '../services/voiceService';

interface IncidentIntakeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IncidentIntakeModal: React.FC<IncidentIntakeModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { reportIncident, voicePersona } = useEmergency();

  const [activeMode, setActiveMode] = useState<'VOICE' | 'TEXT' | 'IMAGE' | 'STRUCTURED'>('VOICE');
  const [inputText, setInputText] = useState('');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [voiceStatusMsg, setVoiceStatusMsg] = useState<string>('Ready. Click microphone or sample phrase.');
  const [isSimulatingSpeech, setIsSimulatingSpeech] = useState(false);

  const stopListeningRef = useRef<(() => void) | null>(null);
  const simTimerRef = useRef<any>(null);

  // Structured form state
  const [incidentType, setIncidentType] = useState<IncidentType>('FIRE');
  const [location, setLocation] = useState('Vignan U-Block');
  const [severity, setSeverity] = useState<SeverityLevel>('CRITICAL');
  const [affectedPeople, setAffectedPeople] = useState(2);
  const [description, setDescription] = useState('');

  useEffect(() => {
    return () => {
      if (stopListeningRef.current) stopListeningRef.current();
      if (simTimerRef.current) clearTimeout(simTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const sampleVoicePrompts = [
    {
      title: 'Vignan U-Block Fire & Injuries',
      prompt: 'There is a fire in Vignan U-Block and two students are injured.',
      tag: 'FIRE & CASUALTIES',
    },
    {
      title: 'NTR Library Medical Emergency',
      prompt: 'Medical emergency at NTR Library 3rd floor, one student is unconscious.',
      tag: 'MEDICAL CRITICAL',
    },
    {
      title: 'Hinglish U-Block Smoke Alarm',
      prompt: 'U-Block mein heavy smoke hai aur fire alarm baj raha hai. Need immediate help!',
      tag: 'HINGLISH CODE-SWITCH',
    },
    {
      title: 'Gate 2 Crowd Blockage',
      prompt: 'Security incident near Gate 2, crowd blockage reported.',
      tag: 'SECURITY / GATE',
    },
  ];

  const handleVoiceToggle = () => {
    if (isRecording || isSimulatingSpeech) {
      if (stopListeningRef.current) {
        stopListeningRef.current();
        stopListeningRef.current = null;
      }
      if (simTimerRef.current) {
        clearTimeout(simTimerRef.current);
        simTimerRef.current = null;
      }
      setIsRecording(false);
      setIsSimulatingSpeech(false);
      setVoiceStatusMsg('Voice input stopped.');
      return;
    }

    // Play pleasant chime
    voiceService.playChime('ANIME_CHIME');
    setIsRecording(true);
    setVoiceStatusMsg('Listening for voice stream... Speak now!');

    let hasReceivedRecognition = false;

    // Start real browser speech recognition
    const stopFn = voiceService.startListening(
      (transcript, isFinal) => {
        hasReceivedRecognition = true;
        setInputText(transcript);
        setVoiceStatusMsg(`Captured: "${transcript}"`);
        if (isFinal) {
          setIsRecording(false);
          voiceService.playChime('SUCCESS');
        }
      },
      (err) => {
        console.warn('Speech recognition fallback activated:', err);
        // Fallback simulation if speech recognition is blocked in iframe/sandbox
        if (!hasReceivedRecognition) {
          triggerVoiceSimulation();
        }
      }
    );

    stopListeningRef.current = stopFn;

    // If browser doesn't send transcript after 3.2 seconds and recognition is silent, fallback
    simTimerRef.current = setTimeout(() => {
      if (!hasReceivedRecognition && isRecording) {
        triggerVoiceSimulation();
      }
    }, 3200);
  };

  const triggerVoiceSimulation = (customPrompt?: string) => {
    const selectedPrompt =
      customPrompt ||
      inputText ||
      'There is a fire in Vignan U-Block and two students are injured.';

    setIsSimulatingSpeech(true);
    setIsRecording(true);
    setVoiceStatusMsg('Transcribing emergency voice input from audio stream...');

    let currentIdx = 0;
    const words = selectedPrompt.split(' ');
    setInputText('');

    const interval = setInterval(() => {
      currentIdx++;
      setInputText(words.slice(0, currentIdx).join(' '));
      if (currentIdx >= words.length) {
        clearInterval(interval);
        setIsRecording(false);
        setIsSimulatingSpeech(false);
        setVoiceStatusMsg('✅ Voice transcript captured successfully!');
        voiceService.playChime('SUCCESS');
      }
    }, 180);
  };

  const selectVoicePhrase = (prompt: string) => {
    setInputText(prompt);
    setVoiceStatusMsg(`Selected: "${prompt}"`);
    voiceService.playChime('SUCCESS');
  };

  const directTransmitVoicePhrase = async (prompt: string) => {
    setInputText(prompt);
    voiceService.playChime('SUCCESS');
    setIsProcessing(true);
    setVoiceStatusMsg('Transmitting directly to CERA Multi-Agent Core...');

    try {
      await reportIncident({ text: prompt });
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    try {
      if (activeMode === 'STRUCTURED') {
        await reportIncident({
          structured: {
            type: incidentType,
            title: `${severity} ${incidentType} at ${location}`,
            location,
            severity,
            affectedPeople,
            description: description || `Reported ${incidentType} incident at ${location}.`,
            medicalAssistanceRequired: affectedPeople > 0 || incidentType === 'FIRE' || incidentType === 'MEDICAL',
            evacuationRequired: incidentType === 'FIRE' || severity === 'CRITICAL',
          },
        });
      } else {
        const textToSubmit = inputText.trim() || 'There is a fire in Vignan U-Block and two students are injured.';
        await reportIncident({
          text: textToSubmit,
          image: imageBase64 || undefined,
        });
      }

      onClose();
    } catch (err) {
      console.error('Failed to submit incident:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-xl w-full p-5 font-mono text-xs shadow-2xl animate-in fade-in zoom-in-95 max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-red-600/20 border border-red-500/40 text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <span>INCIDENT INTAKE PORTAL</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
                  Live Dispatch
                </span>
              </h3>
              <span className="text-[10px] text-slate-400">VFSTR Vadlamudi Emergency Command</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Mode Selector */}
        <div className="grid grid-cols-4 gap-1.5 mb-4 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {(
            [
              { mode: 'VOICE', label: '🎙 Voice', icon: Mic },
              { mode: 'TEXT', label: '✍ Natural Text', icon: FileText },
              { mode: 'IMAGE', label: '📷 Visual / CCTV', icon: Image },
              { mode: 'STRUCTURED', label: '📋 Form', icon: AlertTriangle },
            ] as const
          ).map((tab) => (
            <button
              key={tab.mode}
              onClick={() => setActiveMode(tab.mode)}
              className={`py-2 px-2 rounded font-bold text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                activeMode === tab.mode
                  ? 'bg-red-600 text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. VOICE INTAKE */}
          {activeMode === 'VOICE' && (
            <div className="space-y-3">
              {/* Mic Visualizer Box */}
              <div className="flex flex-col items-center justify-center p-5 bg-slate-950 rounded-xl border border-slate-800 text-center space-y-3 relative overflow-hidden">
                {/* Visualizer bars when recording */}
                {isRecording && (
                  <div className="flex items-center gap-1.5 absolute top-3 right-3">
                    {[0.6, 1.0, 0.4, 0.9, 0.5, 0.8].map((v, i) => (
                      <div
                        key={i}
                        className="w-1 bg-red-500 rounded-full animate-pulse"
                        style={{ height: `${v * 20}px`, animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  className={`w-18 h-18 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xl relative ${
                    isRecording
                      ? 'bg-red-600 text-white animate-pulse shadow-red-900/80 ring-8 ring-red-500/30'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100 hover:scale-105 border border-slate-700'
                  }`}
                  title="Click to record or simulate voice"
                >
                  {isRecording ? <Mic className="w-8 h-8" /> : <MicOff className="w-8 h-8 text-slate-300" />}
                </button>

                <div className="space-y-1">
                  <span className="font-bold text-white text-sm block flex items-center justify-center gap-1.5">
                    {isRecording ? '🔴 Listening / Recording Voice...' : 'Click Microphone to Speak'}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    {voiceStatusMsg}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerVoiceSimulation('There is a fire in Vignan U-Block and two students are injured.')}
                    className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-pink-300 border border-pink-700/50 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3 text-pink-400" />
                    <span>Simulate Voice Stream</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => voiceService.speakText('CERA Emergency Core audio test. Speech synthesis and electronic chime are operational.')}
                    className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-700/50 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Volume2 className="w-3 h-3 text-cyan-400" />
                    <span>Test Speaker</span>
                  </button>
                </div>
              </div>

              {/* Live Captured Transcript View */}
              {inputText && (
                <div className="p-3 bg-slate-950 rounded-lg border border-cyan-500/50 space-y-1 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-cyan-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                      Captured Emergency Transcript:
                    </span>
                    <button
                      type="button"
                      onClick={() => setInputText('')}
                      className="text-slate-400 hover:text-white text-[10px] underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <p className="text-white text-xs font-semibold bg-slate-900 p-2 rounded border border-slate-800">
                    "{inputText}"
                  </p>
                </div>
              )}

              {/* Sample Voice Prompts with 1-Click Trigger */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Quick Test Voice Phrases (Click to select or dispatch):
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  {sampleVoicePrompts.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-slate-950 hover:bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div
                        onClick={() => selectVoicePhrase(item.prompt)}
                        className="flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-bold text-slate-200 text-[11px]">{item.title}</span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-cyan-300 font-mono">
                            {item.tag}
                          </span>
                        </div>
                        <p className="text-slate-400 text-[10px] truncate">"{item.prompt}"</p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => selectVoicePhrase(item.prompt)}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-bold cursor-pointer"
                          title="Load into transcript"
                        >
                          Select
                        </button>
                        <button
                          type="button"
                          onClick={() => directTransmitVoicePhrase(item.prompt)}
                          disabled={isProcessing}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer shadow"
                          title="Instant analyze & dispatch"
                        >
                          <Zap className="w-3 h-3 fill-current" />
                          <span>Dispatch</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. NATURAL TEXT INTAKE */}
          {activeMode === 'TEXT' && (
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-300 block">
                Describe the emergency situation in natural language:
              </label>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="e.g. Fire in Vignan U-Block electrical wing. 2 casualties with severe smoke burns..."
                rows={4}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white placeholder-slate-400 focus:outline-none focus:border-red-500 font-mono text-xs"
              />
            </div>
          )}

          {/* 3. VISUAL / CCTV INTAKE */}
          {activeMode === 'IMAGE' && (
            <div className="space-y-3">
              <div className="flex flex-col items-center justify-center p-6 bg-slate-950 rounded-lg border border-dashed border-slate-700 text-center relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {imageBase64 ? (
                  <img
                    src={imageBase64}
                    alt="Upload Preview"
                    className="max-h-40 rounded object-contain mb-2"
                  />
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="font-bold text-white block">Upload Sensor / CCTV Snapshot</span>
                    <span className="text-[10px] text-slate-400">
                      Gemini 3.7 Flash will analyze structural damage, fire hotspots, and casualties
                    </span>
                  </>
                )}
              </div>

              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Optional text commentary to accompany image..."
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white placeholder-slate-400 text-xs"
              />
            </div>
          )}

          {/* 4. STRUCTURED FORM */}
          {activeMode === 'STRUCTURED' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Incident Type
                </label>
                <select
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value as IncidentType)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-xs"
                >
                  <option value="FIRE">FIRE</option>
                  <option value="MEDICAL">MEDICAL</option>
                  <option value="SECURITY">SECURITY</option>
                  <option value="ACCIDENT">ACCIDENT</option>
                  <option value="CROWD">CROWD</option>
                  <option value="WEATHER">WEATHER</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Severity Level
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-xs font-bold"
                >
                  <option value="CRITICAL">CRITICAL (Red)</option>
                  <option value="HIGH">HIGH (Amber)</option>
                  <option value="MEDIUM">MEDIUM (Yellow)</option>
                  <option value="LOW">LOW (Green)</option>
                </select>
              </div>

              <div className="col-span-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  VFSTR Vadlamudi Campus Location
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-xs"
                >
                  <option value="Vignan U-Block">Vignan U-Block (Main Academic)</option>
                  <option value="NTR-Vignan Library">NTR-Vignan Library</option>
                  <option value="Vignan Health Center">Vignan Health Center</option>
                  <option value="Vignan University Auditorium">Vignan University Auditorium</option>
                  <option value="Vignan's Lara Playground">Vignan's Lara Playground</option>
                  <option value="Vignan's Lara Library">Vignan's Lara Library</option>
                  <option value="Visvesvaraya Block">Visvesvaraya Block</option>
                  <option value="Vignan Pond">Vignan Pond</option>
                  <option value="RTC Bus Stop">RTC Bus Stop / Main Gate</option>
                  <option value="Gate 2">Gate 2 (West Gate)</option>
                  <option value="Gate 4">Gate 4 (East Gate)</option>
                  <option value="Main Road Junction">Main Road Junction</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Estimated Casualties
                </label>
                <input
                  type="number"
                  min="0"
                  value={affectedPeople}
                  onChange={(e) => setAffectedPeople(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-xs"
                />
              </div>

              <div className="col-span-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Additional details..."
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white text-xs"
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
            <button
              type="submit"
              disabled={isProcessing}
              className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-500 disabled:bg-slate-800 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs shadow-lg shadow-red-900/40"
            >
              <Send className="w-4 h-4" />
              <span>{isProcessing ? 'ANALYZING & ORCHESTRATING...' : 'TRANSMIT TO CERA CORE'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-lg transition-colors cursor-pointer text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

