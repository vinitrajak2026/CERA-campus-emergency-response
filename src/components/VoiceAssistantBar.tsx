import React, { useState } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import { Mic, MicOff, Volume2, VolumeX, Sparkles, Send } from 'lucide-react';
import { voiceService } from '../services/voiceService';
import { geminiService } from '../services/geminiService';

export const VoiceAssistantBar: React.FC = () => {
  const { reportIncident, playVoiceBriefing, stopVoice, isSpeaking } = useEmergency();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [stopFn, setStopFn] = useState<(() => void) | null>(null);

  const toggleListening = () => {
    if (isListening) {
      if (stopFn) stopFn();
      setIsListening(false);
    } else {
      setIsListening(true);
      const stop = voiceService.startListening(
        (text) => {
          setTranscript(text);
          setIsListening(false);
          if (text.trim()) {
            reportIncident({ text });
          }
        },
        (err) => {
          console.warn('Voice error:', err);
          setIsListening(false);
        }
      );
      setStopFn(() => stop);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (transcript.trim()) {
      reportIncident({ text: transcript });
      setTranscript('');
    }
  };

  return (
    <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 font-mono text-xs shadow-lg">
      <button
        type="button"
        onClick={toggleListening}
        className={`p-1.5 rounded-full transition-all cursor-pointer ${
          isListening
            ? 'bg-red-600 text-white animate-pulse shadow-red-900/50 ring-2 ring-red-500'
            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
        }`}
        title="Voice Command (English / Hinglish)"
      >
        {isListening ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
      </button>

      <form onSubmit={handleManualSubmit} className="flex-1 flex items-center gap-1.5">
        <input
          type="text"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={isListening ? 'Listening for campus emergency report...' : 'Type or speak emergency command...'}
          className="flex-1 bg-transparent text-white placeholder-slate-400 focus:outline-none text-[11px]"
        />
        {transcript && (
          <button
            type="submit"
            className="p-1 text-cyan-400 hover:text-white cursor-pointer"
          >
            <Send className="w-3 h-3" />
          </button>
        )}
      </form>

      <button
        type="button"
        onClick={() => (isSpeaking ? stopVoice() : playVoiceBriefing())}
        className={`p-1.5 rounded transition-colors cursor-pointer ${
          isSpeaking ? 'bg-red-950 text-red-400 border border-red-800' : 'text-slate-400 hover:text-white'
        }`}
        title="Voice Briefing Audio"
      >
        {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};
