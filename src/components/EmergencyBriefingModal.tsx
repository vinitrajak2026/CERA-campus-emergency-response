import React from 'react';
import { useEmergency } from '../context/EmergencyContext';
import {
  Volume2,
  VolumeX,
  Printer,
  Copy,
  X,
  Radio,
  Shield,
  HeartPulse,
  Navigation,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface EmergencyBriefingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EmergencyBriefingModal: React.FC<EmergencyBriefingModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { briefing, playVoiceBriefing, stopVoice, isSpeaking, voicePersona } = useEmergency();

  if (!isOpen || !briefing) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full p-5 font-mono text-xs shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-400">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider block">
                CERA OFFICIAL EMERGENCY SITUATION REPORT
              </span>
              <h3 className="font-bold text-white text-base">{briefing.title}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Headline Banner */}
        <div className="p-3 bg-red-950/40 border border-red-500/60 rounded-lg text-white font-bold text-sm">
          {briefing.headline}
        </div>

        {/* Audio Operator Broadcast Player */}
        <div className="p-3 bg-slate-950 border border-pink-500/50 rounded-lg flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-pink-950 text-pink-400">
              <Volume2 className={`w-5 h-5 ${isSpeaking ? 'animate-bounce' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white block text-xs">
                  {isSpeaking ? 'Voice Alert Broadcasting Live...' : 'Humanized Voice Broadcast'}
                </span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-pink-950 border border-pink-700 text-pink-300 font-bold flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" />
                  {voicePersona === 'ANIME_GIRL' ? 'Airi (Anime Girl)' : voicePersona === 'SWEET_GIRL' ? 'Yuki (Human Girl)' : 'Priya (Dispatcher)'}
                </span>
              </div>
              <span className="text-[10px] text-slate-400">
                Natural pitch-tuned voice with Web Audio electronic alert chime
              </span>
            </div>
          </div>
          <button
            onClick={() => (isSpeaking ? stopVoice() : playVoiceBriefing())}
            className={`px-3.5 py-2 rounded font-bold transition-colors cursor-pointer flex items-center gap-1.5 text-xs shadow ${
              isSpeaking
                ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
                : 'bg-pink-600 hover:bg-pink-500 text-white'
            }`}
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isSpeaking ? 'Stop Audio' : 'Play Spoken Alert'}</span>
          </button>
        </div>

        {/* Evacuation Route */}
        <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-1.5">
          <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block">
            OFFICIAL SAFE EVACUATION CORRIDOR
          </span>
          <div className="flex items-center gap-1 flex-wrap text-white">
            {briefing.evacuationRoute.map((step, idx) => (
              <React.Fragment key={idx}>
                <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700 font-bold">
                  {step}
                </span>
                {idx < briefing.evacuationRoute.length - 1 && (
                  <span className="text-cyan-400 font-bold">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Public & Internal Instructions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              PUBLIC ACTION DIRECTIVES
            </span>
            <ul className="space-y-1 text-slate-300">
              {briefing.publicInstructions.map((ins, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-red-400 font-bold">›</span>
                  <span>{ins}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              INTERNAL RESPONDER DIRECTIVES
            </span>
            <ul className="space-y-1 text-slate-300">
              {briefing.internalActions.map((act, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-cyan-400 font-bold">›</span>
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Assigned Units */}
        <div className="p-2.5 bg-slate-950 border border-slate-800 rounded text-[11px] text-slate-400">
          <span className="font-bold text-white">Deployed Units: </span>
          {briefing.assignedUnits.join(', ') || 'No active units currently dispatched'}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <span className="text-[10px] text-slate-400">Generated: {briefing.generatedAt}</span>
          <button
            onClick={onClose}
            className="py-1.5 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded transition-colors cursor-pointer text-xs"
          >
            Close Briefing
          </button>
        </div>
      </div>
    </div>
  );
};
