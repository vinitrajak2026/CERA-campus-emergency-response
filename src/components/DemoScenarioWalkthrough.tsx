import React from 'react';
import { useEmergency } from '../context/EmergencyContext';
import {
  Play,
  RotateCcw,
  Sparkles,
  Flame,
  HeartPulse,
  Users,
  ShieldAlert,
  Volume2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

export const DemoScenarioWalkthrough: React.FC = () => {
  const {
    isDemoRunning,
    activeDemoStep,
    runFullDemo,
    resetToInitialState,
    reportIncident,
    playVoiceBriefing,
    briefing,
  } = useEmergency();

  const demoSteps = [
    { num: 1, label: 'Incident Ingestion', desc: 'Fire & 2 casualties reported at Vignan U-Block' },
    { num: 2, label: 'Gemini NLU', desc: 'Understanding location, risks, and severity' },
    { num: 3, label: 'Severity: CRITICAL', desc: 'Life safety risk flagged' },
    { num: 5, label: 'Agent Delegation', desc: 'Subtasks assigned to 5 specialized agents' },
    { num: 6, label: 'Tool Executions', desc: 'Real tools query status of ambulances & teams' },
    { num: 8, label: 'Dijkstra Safe Corridor', desc: 'Primary route to Health Center calculated' },
    { num: 10, label: 'Human-in-the-Loop', desc: 'High-impact authorization screen presented' },
    { num: 12, label: 'Simulated Dispatch', desc: 'Resources assigned (AVAILABLE → ASSIGNED)' },
    { num: 14, label: 'Emergency Voice PA', desc: 'Natural female voice speaks briefing' },
    { num: 15, label: 'Road Obstruction', desc: 'Main Road Junction blocked by heavy smoke' },
    { num: 16, label: 'Autonomous Re-plan', desc: 'Transport agent calculates Visvesvaraya detour' },
    { num: 19, label: 'Broadcast Update', desc: 'Updated siren alert transmitted' },
    { num: 21, label: 'Resolution', desc: 'Incident closed, all units returned to standby' },
  ];

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 font-mono text-xs space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-white tracking-wide">HACKATHON AGENTIC DEMO SUITE</h3>
            <span className="text-[10px] text-slate-400">VFSTR Vadlamudi Multi-Agent Command Core</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetToInitialState}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold transition-colors cursor-pointer flex items-center gap-1 text-[10px]"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset State</span>
          </button>
        </div>
      </div>

      {/* Primary 1-Click Autonomous Demo Banner */}
      <div className="p-3 bg-gradient-to-r from-red-950/60 via-slate-900 to-cyan-950/60 border border-red-500/50 rounded-lg flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] px-2 py-0.5 rounded bg-red-600 text-white font-bold animate-pulse">
              MASTER DEMO
            </span>
            <span className="font-bold text-white text-sm">Full 23-Step Autonomous Lifecycle</span>
          </div>
          <p className="text-[11px] text-slate-300">
            Executes full Incident → NLU → Delegation → Tool Calls → Human Approval → Dispatch → Roadblock → Re-plan → Resolution loop.
          </p>
        </div>

        <button
          onClick={runFullDemo}
          disabled={isDemoRunning}
          className="w-full md:w-auto py-2.5 px-5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-red-900/40 shrink-0 text-xs"
        >
          <Play className={`w-4 h-4 ${isDemoRunning ? 'animate-spin' : 'fill-current'}`} />
          <span>{isDemoRunning ? `EXECUTING STEP ${activeDemoStep}/23...` : '▶ RUN FULL AGENTIC DEMO'}</span>
        </button>
      </div>

      {/* 23-Step Visual Progress Bar */}
      {isDemoRunning && (
        <div className="p-2.5 bg-slate-950 border border-cyan-800/80 rounded space-y-1.5 animate-in fade-in">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-cyan-400 font-bold">ACTIVE DEMO STEP: {activeDemoStep} OF 23</span>
            <span className="text-slate-400 font-mono">Running Real Tools & Re-planning</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-cyan-500 h-full transition-all duration-300"
              style={{ width: `${(activeDemoStep / 23) * 100}%` }}
            />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-1 pt-1 text-[9px] text-slate-400">
            {demoSteps.slice(0, 4).map((s) => (
              <div
                key={s.num}
                className={`p-1 rounded border ${
                  activeDemoStep >= s.num
                    ? 'bg-cyan-950/80 border-cyan-600 text-cyan-200'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <span className="font-bold">Step {s.num}:</span> {s.label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Individual Scenario Fast-Triggers */}
      <div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
          INDIVIDUAL SCENARIO FAST-TRIGGERS (VFSTR VADLAMUDI)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {/* Scenario 1 */}
          <button
            onClick={() =>
              reportIncident({
                structured: {
                  type: 'FIRE',
                  title: 'Fire in Vignan U-Block Lab',
                  location: 'Vignan U-Block',
                  severity: 'CRITICAL',
                  severityReason: 'Active lab fire with 2 casualties and chemical fume hazard',
                  description: 'Fire on 2nd floor electrical room. 2 students injured.',
                  affectedPeople: 2,
                  medicalAssistanceRequired: true,
                  evacuationRequired: true,
                },
              })
            }
            className="p-2.5 bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-red-500/60 rounded text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-white group-hover:text-red-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-red-500" />
                Vignan U-Block Fire
              </span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-950 text-red-400 border border-red-800">
                CRITICAL
              </span>
            </div>
            <p className="text-[10px] text-slate-400 line-clamp-2">
              Chemical fire with 2 casualties. Dispatches Fire Team, Security Team A, and Ambulance 2.
            </p>
          </button>

          {/* Scenario 2 */}
          <button
            onClick={() =>
              reportIncident({
                structured: {
                  type: 'MEDICAL',
                  title: 'Medical Emergency at NTR-Vignan Library',
                  location: 'NTR-Vignan Library',
                  severity: 'HIGH',
                  severityReason: 'Student collapsed in 3rd floor reading hall with cardiac symptoms',
                  description: 'Unconscious student requires urgent ALS ambulance and paramedic revival.',
                  affectedPeople: 1,
                  medicalAssistanceRequired: true,
                  evacuationRequired: false,
                },
              })
            }
            className="p-2.5 bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-rose-500/60 rounded text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-white group-hover:text-rose-400 flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                NTR Library Medical
              </span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-950 text-rose-400 border border-rose-800">
                HIGH
              </span>
            </div>
            <p className="text-[10px] text-slate-400 line-clamp-2">
              1 unconscious casualty. Dispatches First Aid Team 2 and Ambulance 1 (ALS).
            </p>
          </button>

          {/* Scenario 3 */}
          <button
            onClick={() =>
              reportIncident({
                structured: {
                  type: 'CROWD',
                  title: 'Crowd Surge at RTC Bus Stop / Gate 1',
                  location: 'RTC Bus Stop',
                  severity: 'MEDIUM',
                  severityReason: 'Heavy transit congestion and panic at highway bus terminal',
                  description: 'Excess crowd buildup during evening departure on State Highway 261.',
                  affectedPeople: 0,
                  medicalAssistanceRequired: false,
                  evacuationRequired: false,
                },
              })
            }
            className="p-2.5 bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/60 rounded text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-white group-hover:text-amber-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-500" />
                RTC Bus Stop Surge
              </span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-800">
                MEDIUM
              </span>
            </div>
            <p className="text-[10px] text-slate-400 line-clamp-2">
              Gate congestion. Deploys Security Team C and Traffic Marshalling.
            </p>
          </button>
        </div>
      </div>

      {/* Voice Briefing Player Banner */}
      {briefing && (
        <div className="p-2.5 bg-slate-950 border border-slate-800 rounded flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span className="text-white font-bold text-[11px]">Emergency Voice Broadcast Ready</span>
          </div>
          <button
            onClick={() => playVoiceBriefing()}
            className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded transition-colors cursor-pointer flex items-center gap-1 text-[10px]"
          >
            <Volume2 className="w-3 h-3" />
            <span>Listen Voice Briefing</span>
          </button>
        </div>
      )}
    </div>
  );
};
