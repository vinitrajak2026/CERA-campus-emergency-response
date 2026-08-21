import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Radio,
  Volume2,
  VolumeX,
  PlusCircle,
  PlayCircle,
  FileText,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Download,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';

interface NavbarProps {
  onOpenIntake: () => void;
  onOpenBriefing: () => void;
  onOpenDemo: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenIntake,
  onOpenBriefing,
  onOpenDemo,
}) => {
  const {
    incidents,
    resources,
    approvalQueue,
    ttsEnabled,
    setTtsEnabled,
    resetToInitialState,
  } = useEmergency();

  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
      setCurrentDate(
        now.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const activeIncidentsCount = incidents.filter(
    (i) => i.status !== 'CLOSED' && i.status !== 'RESOLVED_SIMULATED'
  ).length;

  const pendingApprovalsCount = approvalQueue.filter(
    (a) => a.status === 'PENDING'
  ).length;

  const availableResourcesCount = resources.filter(
    (r) => r.status === 'AVAILABLE'
  ).length;

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 px-4 lg:px-6 py-3.5 shadow-md">
      <div className="flex items-center justify-between gap-4 max-w-7xl mx-auto">
        {/* Brand Zone */}
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="w-10 h-10 bg-red-600 rounded flex items-center justify-center font-bold text-white shadow-lg shadow-red-900/30 text-lg font-mono tracking-tight shrink-0">
            C
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white leading-none">
                CERA
              </h1>
              <span className="text-[9px] px-1.5 py-0.5 rounded font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700 tracking-wider">
                v1.0.4
              </span>
            </div>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1 hidden sm:block font-medium">
              Campus Emergency Response Assistant
            </p>
          </div>
        </div>

        {/* Operational System Metrics */}
        <div className="hidden lg:flex items-center gap-5 text-xs font-mono">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-slate-950/80 border border-slate-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              System Operational
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border transition-colors ${
              activeIncidentsCount > 0
                ? 'bg-red-500/10 border-red-500/40 text-red-400'
                : 'bg-slate-950/80 border-slate-800 text-slate-400'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="font-bold">Active Incidents: {activeIncidentsCount}</span>
          </div>

          {pendingApprovalsCount > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/10 border border-amber-500/40 text-amber-400 animate-pulse">
              <Radio className="w-3.5 h-3.5" />
              <span className="font-bold">Pending Approvals: {pendingApprovalsCount}</span>
            </div>
          )}

          {/* Live Clock & Date */}
          <div className="text-right pl-2 border-l border-slate-800">
            <div className="text-sm font-mono font-bold text-white tracking-wide">
              {currentTime || '14:32:05'}
            </div>
            <div className="text-[9px] text-slate-500 uppercase tracking-wider font-mono">
              {currentDate || 'CAMPUS TIME'}
            </div>
          </div>
        </div>

        {/* Action Controls Zone */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Master Demo Walkthrough */}
          <button
            onClick={onOpenDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md cursor-pointer whitespace-nowrap"
            title="Interactive Step-by-Step Hackathon Judge Demo"
          >
            <PlayCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Demo Walkthrough</span>
          </button>

          {/* New Incident Report */}
          <button
            onClick={onOpenIntake}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded bg-red-600 hover:bg-red-500 text-white transition-all shadow-lg shadow-red-900/30 cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Report Incident</span>
          </button>

          {/* Emergency Briefing Document */}
          <button
            onClick={onOpenBriefing}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
            title="Generate Emergency Briefing & Campus Alerts"
          >
            <FileText className="w-4 h-4 text-slate-400" />
            <span className="hidden md:inline">Briefing</span>
          </button>

          {/* Download Project ZIP */}
          <a
            href="/cera-project.zip"
            download="cera-emergency-response-project.zip"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer shadow-md whitespace-nowrap"
            title="Download Complete Codebase (.zip)"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">ZIP</span>
          </a>

          {/* Audio Voice Toggle */}
          <button
            onClick={() => setTtsEnabled(!ttsEnabled)}
            className={`p-1.5 rounded border transition-colors cursor-pointer ${
              ttsEnabled
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
            title={ttsEnabled ? 'Voice audio enabled (Click to mute)' : 'Voice audio muted (Click to enable)'}
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Reset System State */}
          <button
            onClick={resetToInitialState}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            title="Reset system state to default readiness"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

