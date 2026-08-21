import React, { useState, useEffect } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import { VoicePersona, voiceService } from '../services/voiceService';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Sliders,
  Play,
  Square,
  Music,
  X,
  Radio,
  CheckCircle2,
  Heart,
  Bot,
  Zap,
} from 'lucide-react';

interface VoiceStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VoiceStudioModal: React.FC<VoiceStudioModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    voicePersona,
    setVoicePersona,
    voicePitch,
    setVoicePitch,
    voiceRate,
    setVoiceRate,
    isChimeEnabled,
    setIsChimeEnabled,
    isSpeaking,
    stopVoice,
    testVoiceSample,
    playVoiceBriefing,
    briefing,
  } = useEmergency();

  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');

  useEffect(() => {
    const updateVoices = () => {
      const voices = voiceService.getAvailableVoices();
      setAvailableVoices(voices);
    };
    updateVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const personas: {
    id: VoicePersona;
    name: string;
    badge: string;
    description: string;
    icon: typeof Sparkles;
    color: string;
  }[] = [
    {
      id: 'ANIME_GIRL',
      name: 'Anime Girl AI (Airi-chan)',
      badge: 'POPULAR & LIVELY',
      description: 'High-pitch (1.4x), cheerful, cute, and crystal-clear anime heroine voice with electronic arpeggio chime.',
      icon: Sparkles,
      color: 'border-pink-500 bg-pink-950/30 text-pink-300',
    },
    {
      id: 'SWEET_GIRL',
      name: 'Sweet Human Girl (Yuki / Maya)',
      badge: 'WARM & NATURAL',
      description: 'Gentle, natural humanized female voice (1.25x pitch) with soothing cadence for panic reduction.',
      icon: Heart,
      color: 'border-rose-500 bg-rose-950/30 text-rose-300',
    },
    {
      id: 'PRO_OPERATOR',
      name: 'Campus Dispatcher (Priya)',
      badge: 'CRISP & FORMAL',
      description: 'Professional emergency dispatcher voice with clear diction and dual-tone alert siren.',
      icon: Radio,
      color: 'border-cyan-500 bg-cyan-950/30 text-cyan-300',
    },
    {
      id: 'SYSTEM_AI',
      name: 'Neutral Core AI',
      badge: 'STANDARD',
      description: 'Default balanced synthetic voice.',
      icon: Bot,
      color: 'border-slate-600 bg-slate-900 text-slate-300',
    },
  ];

  const handleVoiceSelection = (voiceName: string) => {
    setSelectedVoice(voiceName);
    voiceService.config.selectedVoiceName = voiceName;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-xl w-full p-5 font-mono text-xs shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-pink-600/20 border border-pink-500/50 text-pink-400">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <span>VOICE & AUDIO STUDIO</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-pink-950 text-pink-300 border border-pink-700">
                  Anime & Human Voice Tuner
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Configure natural humanized speech personas and Web Audio chimes
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Audio Visualizer Bar */}
        <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-end gap-1 h-6">
              {[0.4, 0.9, 0.6, 1.0, 0.7, 0.3, 0.8, 0.5].map((h, i) => (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-150 ${
                    isSpeaking
                      ? 'bg-pink-400 animate-pulse'
                      : 'bg-slate-700'
                  }`}
                  style={{
                    height: isSpeaking ? `${Math.max(20, h * 100)}%` : '20%',
                  }}
                />
              ))}
            </div>
            <div>
              <span className="font-bold text-white text-xs block">
                {isSpeaking ? 'Audio Output Active (Playing...)' : 'Audio Engine Ready (Web Audio + Speech API)'}
              </span>
              <span className="text-[10px] text-slate-400">
                Active Persona: <strong className="text-pink-300">{voicePersona}</strong> (Pitch: {voicePitch.toFixed(2)}x, Rate: {voiceRate.toFixed(2)}x)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSpeaking ? (
              <button
                onClick={stopVoice}
                className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1.5 text-xs cursor-pointer shadow"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                onClick={testVoiceSample}
                className="px-3 py-1.5 rounded bg-pink-600 hover:bg-pink-500 text-white font-bold flex items-center gap-1.5 text-xs cursor-pointer shadow"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Test Voice Sample</span>
              </button>
            )}
          </div>
        </div>

        {/* Persona Cards */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            SELECT VOICE PERSONA
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {personas.map((p) => {
              const isSelected = voicePersona === p.id;
              const Icon = p.icon;
              return (
                <div
                  key={p.id}
                  onClick={() => setVoicePersona(p.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? `${p.color} ring-2 ring-pink-500/50 shadow-lg`
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <Icon className="w-4 h-4" />
                      <span>{p.name}</span>
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-pink-400" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-300 leading-relaxed mb-2">
                    {p.description}
                  </p>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 font-mono">
                    {p.badge}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Voice Sliders (Pitch & Rate) */}
        <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              Fine-Tuning Acoustic Parameters
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pitch */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300">Pitch (Voice Height):</span>
                <span className="font-bold text-pink-400">{voicePitch.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="1.8"
                step="0.05"
                value={voicePitch}
                onChange={(e) => setVoicePitch(parseFloat(e.target.value))}
                className="w-full accent-pink-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-400">
                <span>Deep (0.8x)</span>
                <span>Natural (1.2x)</span>
                <span>Anime Cute (1.45x)</span>
              </div>
            </div>

            {/* Speed / Rate */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300">Speech Rate (Speed):</span>
                <span className="font-bold text-cyan-400">{voiceRate.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.7"
                max="1.5"
                step="0.05"
                value={voiceRate}
                onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-400">
                <span>Slow (0.7x)</span>
                <span>Normal (1.0x)</span>
                <span>Fast (1.3x)</span>
              </div>
            </div>
          </div>

          {/* Sound Chime Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <div className="flex items-center gap-2">
              <Music className="w-3.5 h-3.5 text-pink-400" />
              <span className="text-[11px] text-slate-300">
                Play Electronic Anime Chime before broadcast
              </span>
            </div>
            <button
              onClick={() => setIsChimeEnabled(!isChimeEnabled)}
              className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                isChimeEnabled
                  ? 'bg-pink-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {isChimeEnabled ? 'CHIME ON' : 'MUTED'}
            </button>
          </div>

          {/* Underlying System Voice Picker */}
          {availableVoices.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-1">
              <label className="text-[10px] text-slate-400 block font-bold">
                Installed Browser Voice Profile (Optional Override):
              </label>
              <select
                value={selectedVoice}
                onChange={(e) => handleVoiceSelection(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white text-[10px] focus:outline-none focus:border-pink-500"
              >
                <option value="">Auto-Detect Best Natural Female Voice (Recommended)</option>
                {availableVoices.map((v, idx) => (
                  <option key={idx} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <button
            onClick={() => playVoiceBriefing()}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer text-xs"
          >
            <Volume2 className="w-3.5 h-3.5 text-pink-400" />
            <span>Play Current Incident Briefing</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded transition-colors cursor-pointer text-xs"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};
