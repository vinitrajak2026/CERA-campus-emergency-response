import React, { useState } from 'react';
import { EmergencyProvider, useEmergency } from './context/EmergencyContext';
import { CommandMap } from './components/CommandMap';
import { AgentActivityPanel } from './components/AgentActivityPanel';
import { HumanApprovalCard } from './components/HumanApprovalCard';
import { DemoScenarioWalkthrough } from './components/DemoScenarioWalkthrough';
import { ResourceMatrix } from './components/ResourceMatrix';
import { AuditTrail } from './components/AuditTrail';
import { IncidentIntakeModal } from './components/IncidentIntakeModal';
import { EmergencyBriefingModal } from './components/EmergencyBriefingModal';
import { VoiceStudioModal } from './components/VoiceStudioModal';
import { VoiceCommandCenter } from './components/VoiceCommandCenter';
import { TwilioCommunicationCenter } from './components/TwilioCommunicationCenter';
import {
  ShieldAlert,
  Flame,
  Radio,
  PlusCircle,
  Play,
  Layers,
  FileText,
  Activity,
  Compass,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Volume2,
  VolumeX,
  Sparkles,
  Sliders,
  Mic,
  PhoneCall,
} from 'lucide-react';

const DashboardContent: React.FC = () => {
  const {
    incidents,
    selectedIncident,
    activeApproval,
    briefing,
    isDemoRunning,
    activeDemoStep,
    runFullDemo,
    resolveIncident,
    resetToInitialState,
    playVoiceBriefing,
    stopVoice,
    isSpeaking,
    voicePersona,
    testVoiceSample,
  } = useEmergency();

  const [activeView, setActiveView] = useState<'DASHBOARD' | 'VOICE' | 'COMMS' | 'MAP' | 'AGENTS' | 'RESOURCES' | 'AUDIT'>('DASHBOARD');
  const [isIntakeOpen, setIsIntakeOpen] = useState(false);
  const [isBriefingOpen, setIsBriefingOpen] = useState(false);
  const [isVoiceStudioOpen, setIsVoiceStudioOpen] = useState(false);

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 font-mono overflow-hidden">
      {/* Top Header Bar */}
      <header className="h-14 bg-slate-900/95 border-b border-slate-800 px-4 flex items-center justify-between shrink-0 z-30 select-none">
        {/* Brand Zone */}
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-red-600/20 border border-red-500/50 text-red-500 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-white tracking-wider text-sm">CERA</h1>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-950 text-red-400 border border-red-800 font-bold">
                VFSTR VADLAMUDI
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Campus Emergency Response Assistant</p>
          </div>
        </div>

        {/* View Navigation */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800 text-xs">
          {(
            [
              { id: 'DASHBOARD', label: 'Command Core' },
              { id: 'VOICE', label: '🎙 Voice Center' },
              { id: 'COMMS', label: '📞 Twilio Center' },
              { id: 'MAP', label: 'Tactical Grid' },
              { id: 'AGENTS', label: 'Multi-Agent Logs' },
              { id: 'RESOURCES', label: 'Resource Matrix' },
              { id: 'AUDIT', label: 'Audit Trail' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`px-3 py-1.5 rounded font-bold transition-all cursor-pointer ${
                activeView === tab.id
                  ? 'bg-red-600 text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Voice Studio / Persona Button */}
          <button
            onClick={() => setIsVoiceStudioOpen(true)}
            className={`py-1.5 px-3 rounded-lg border font-bold flex items-center gap-1.5 transition-all cursor-pointer text-xs ${
              isSpeaking
                ? 'bg-pink-950 border-pink-500 text-pink-200 animate-pulse shadow-[0_0_12px_rgba(236,72,153,0.4)]'
                : 'bg-slate-900 hover:bg-slate-800 border-pink-500/40 text-pink-300'
            }`}
            title="Configure Anime Voice & Audio Parameters"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isSpeaking ? 'text-pink-400 animate-spin' : 'text-pink-400'}`} />
            <span className="hidden sm:inline">Voice:</span>
            <span className="font-bold">{voicePersona === 'ANIME_GIRL' ? 'Airi (Anime)' : voicePersona === 'SWEET_GIRL' ? 'Yuki (Human)' : 'Priya'}</span>
          </button>

          {/* Master Demo Button */}
          <button
            onClick={runFullDemo}
            disabled={isDemoRunning}
            className="py-1.5 px-3.5 bg-red-600 hover:bg-red-500 disabled:bg-slate-800 text-white font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer text-xs shadow-lg shadow-red-900/40"
          >
            <Play className={`w-3.5 h-3.5 ${isDemoRunning ? 'animate-spin' : 'fill-current'}`} />
            <span>{isDemoRunning ? `STEP ${activeDemoStep}/23...` : '▶ RUN FULL AGENTIC DEMO'}</span>
          </button>

          {/* New Incident Button */}
          <button
            onClick={() => setIsIntakeOpen(true)}
            className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer text-xs"
          >
            <PlusCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span>Report Incident</span>
          </button>
        </div>
      </header>

      {/* Safety Simulation Disclaimer Banner */}
      <div className="bg-amber-950/40 border-b border-amber-800/60 px-4 py-1 flex items-center justify-between text-[11px] text-amber-300">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>
            <strong>HACKATHON SIMULATION</strong> — All emergency dispatches, perimeter controls, and medical routing are simulated on VFSTR Vadlamudi campus grid.
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono">
          <span>Target: <strong>VFSTR Vadlamudi, AP</strong></span>
          <span>Engine: <strong>Gemini 3.7 Flash + Multi-Agent Core</strong></span>
        </div>
      </div>

      {/* Main Workspace Body */}
      <main className="flex-1 overflow-hidden p-3">
        {activeView === 'DASHBOARD' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 h-full overflow-y-auto lg:overflow-hidden">
            {/* Left Column: Tactical Map, Voice Center & Approvals (7 cols) */}
            <div className="lg:col-span-7 flex flex-col gap-3 h-full overflow-y-auto pr-1">
              {/* Voice Command Center Quick Panel */}
              <VoiceCommandCenter />

              {/* Human-in-the-Loop Card (Pops up when action requires approval) */}
              {activeApproval && <HumanApprovalCard />}

              {/* Tactical Campus Map */}
              <div className="flex-1 min-h-[380px]">
                <CommandMap />
              </div>

              {/* Active Incident Summary & Controls */}
              {selectedIncident && (
                <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-2 text-xs shrink-0">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{selectedIncident.title}</span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                          selectedIncident.severity === 'CRITICAL'
                            ? 'bg-red-950 text-red-400 border border-red-800'
                            : 'bg-amber-950 text-amber-400 border border-amber-800'
                        }`}
                      >
                        {selectedIncident.severity}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{selectedIncident.description}</p>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-auto">
                    <button
                      onClick={() => setIsBriefingOpen(true)}
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded flex items-center gap-1 cursor-pointer text-[11px]"
                    >
                      <FileText className="w-3.5 h-3.5 text-cyan-400" />
                      <span>View Briefing</span>
                    </button>

                    <button
                      onClick={() => resolveIncident(selectedIncident.id)}
                      className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded flex items-center gap-1 cursor-pointer text-[11px]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Multi-Agent Activity & Demo Suite (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-3 h-full overflow-y-auto">
              {/* Agent Console */}
              <div className="flex-1 min-h-[300px]">
                <AgentActivityPanel />
              </div>

              {/* Demo Scenario Walkthrough */}
              <div className="shrink-0">
                <DemoScenarioWalkthrough />
              </div>
            </div>
          </div>
        )}

        {activeView === 'VOICE' && (
          <div className="h-full overflow-y-auto space-y-4 max-w-5xl mx-auto p-2">
            <VoiceCommandCenter />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-[450px]">
                <CommandMap />
              </div>
              <div className="h-[450px]">
                <AgentActivityPanel />
              </div>
            </div>
          </div>
        )}

        {activeView === 'COMMS' && (
          <div className="h-full">
            <TwilioCommunicationCenter />
          </div>
        )}

        {activeView === 'MAP' && (
          <div className="h-full">
            <CommandMap />
          </div>
        )}

        {activeView === 'AGENTS' && (
          <div className="h-full">
            <AgentActivityPanel />
          </div>
        )}

        {activeView === 'RESOURCES' && (
          <div className="h-full">
            <ResourceMatrix />
          </div>
        )}

        {activeView === 'AUDIT' && (
          <div className="h-full">
            <AuditTrail />
          </div>
        )}
      </main>

      {/* Modals */}
      <IncidentIntakeModal
        isOpen={isIntakeOpen}
        onClose={() => setIsIntakeOpen(false)}
      />

      <EmergencyBriefingModal
        isOpen={isBriefingOpen}
        onClose={() => setIsBriefingOpen(false)}
      />

      <VoiceStudioModal
        isOpen={isVoiceStudioOpen}
        onClose={() => setIsVoiceStudioOpen(false)}
      />
    </div>
  );
};

export function App() {
  return (
    <EmergencyProvider>
      <DashboardContent />
    </EmergencyProvider>
  );
}

export default App;
