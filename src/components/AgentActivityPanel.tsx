import React, { useState } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import { AgentRole, ToolExecutionLog, OrchestratorLifecycleState } from '../types/emergency';
import {
  Cpu,
  Shield,
  HeartPulse,
  Navigation,
  Wrench,
  Radio,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Terminal,
  Activity,
  Zap,
} from 'lucide-react';

export const AgentActivityPanel: React.FC = () => {
  const {
    toolLogs,
    orchestratorState,
    orchestratorStatusMessage,
    selectedIncident,
  } = useEmergency();

  const [activeTab, setActiveTab] = useState<'CONSOLE' | 'AGENTS' | 'REASONING'>('CONSOLE');
  const [selectedLog, setSelectedLog] = useState<ToolExecutionLog | null>(null);

  const lifecycleStages: { state: OrchestratorLifecycleState; label: string }[] = [
    { state: 'OBSERVE', label: '1. Observe' },
    { state: 'UNDERSTAND', label: '2. Understand' },
    { state: 'PLAN', label: '3. Plan' },
    { state: 'DELEGATE', label: '4. Delegate' },
    { state: 'EXECUTE_TOOLS', label: '5. Tools' },
    { state: 'DECIDE', label: '6. Decide' },
    { state: 'AWAITING_APPROVAL', label: '7. Approval' },
    { state: 'EXECUTE_APPROVED', label: '8. Dispatch' },
    { state: 'REPLANNING', label: '9. Re-plan' },
    { state: 'COMPLETED', label: '10. Done' },
  ];

  const getAgentIcon = (role: AgentRole) => {
    switch (role) {
      case 'SECURITY':
        return <Shield className="w-3.5 h-3.5 text-blue-400" />;
      case 'MEDICAL':
        return <HeartPulse className="w-3.5 h-3.5 text-rose-400" />;
      case 'TRANSPORT':
        return <Navigation className="w-3.5 h-3.5 text-amber-400" />;
      case 'FACILITIES':
        return <Wrench className="w-3.5 h-3.5 text-orange-400" />;
      case 'COMMUNICATION':
        return <Radio className="w-3.5 h-3.5 text-emerald-400" />;
      default:
        return <Cpu className="w-3.5 h-3.5 text-purple-400" />;
    }
  };

  const assessments = selectedIncident?.assessments || [];

  return (
    <div className="flex flex-col h-full bg-slate-900/90 border border-slate-800 rounded-lg overflow-hidden font-mono text-xs">
      {/* Header & Tabs */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-950 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span className="font-bold text-white tracking-wider">CERA MULTI-AGENT EXECUTION CORE</span>
        </div>
        <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded border border-slate-800">
          <button
            onClick={() => setActiveTab('CONSOLE')}
            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
              activeTab === 'CONSOLE' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Live Tool Stream ({toolLogs.length})
          </button>
          <button
            onClick={() => setActiveTab('AGENTS')}
            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
              activeTab === 'AGENTS' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Agent Syntheses ({assessments.length})
          </button>
          <button
            onClick={() => setActiveTab('REASONING')}
            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
              activeTab === 'REASONING' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Orchestrator Plan
          </button>
        </div>
      </div>

      {/* Orchestrator Lifecycle Bar */}
      <div className="px-3 py-2 bg-slate-950/60 border-b border-slate-800/80">
        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
          <span className="font-bold text-cyan-400">LIFECYCLE STATE: {orchestratorState}</span>
          <span className="text-slate-300 truncate max-w-[280px]">{orchestratorStatusMessage}</span>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {lifecycleStages.map((stage, idx) => {
            const isActive = orchestratorState === stage.state;
            return (
              <div
                key={idx}
                className={`flex-1 min-w-[62px] py-1 px-1 text-[9px] text-center rounded border transition-all ${
                  isActive
                    ? 'bg-cyan-950 border-cyan-500 text-cyan-200 font-bold shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {stage.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Body Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {/* TAB 1: LIVE TOOL STREAM */}
        {activeTab === 'CONSOLE' && (
          <div className="space-y-2">
            {toolLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400 text-center space-y-2">
                <Terminal className="w-8 h-8 text-slate-400" />
                <p>No tool execution logs yet.</p>
                <p className="text-[10px] text-slate-400">
                  Trigger an incident report or click "RUN FULL AGENTIC DEMO" to observe live agent tool execution.
                </p>
              </div>
            ) : (
              toolLogs.map((log) => (
                <div
                  key={log.id}
                  onClick={() => setSelectedLog(log)}
                  className={`p-2.5 rounded border transition-all cursor-pointer ${
                    log.status === 'CONFLICT'
                      ? 'bg-amber-950/20 border-amber-800/80 hover:bg-amber-950/30'
                      : log.status === 'FAILURE'
                      ? 'bg-red-950/20 border-red-800/80 hover:bg-red-950/30'
                      : 'bg-slate-950/60 border-slate-800/90 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      {getAgentIcon(log.agentRole)}
                      <span className="font-bold text-white text-[11px]">{log.agentRole}</span>
                      <span className="text-[10px] text-cyan-400 font-mono">→ {log.toolName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                          log.status === 'SUCCESS'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : log.status === 'CONFLICT'
                            ? 'bg-amber-950 text-amber-400 border border-amber-800'
                            : 'bg-red-950 text-red-400 border border-red-800'
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="text-[10px] text-slate-400">{log.timestamp} ({log.durationMs}ms)</span>
                    </div>
                  </div>

                  {log.reasoningNote && (
                    <p className="text-[10px] text-slate-300 mb-1.5 pl-5 border-l-2 border-slate-700">
                      {log.reasoningNote}
                    </p>
                  )}

                  {/* Collapsible/Preview JSON Result */}
                  <div className="bg-slate-950 p-1.5 rounded text-[10px] text-slate-400 overflow-x-auto max-h-24">
                    <code>{JSON.stringify(log.result, null, 2)}</code>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: SPECIALIZED AGENT SYNTHESES */}
        {activeTab === 'AGENTS' && (
          <div className="space-y-3">
            {assessments.length === 0 ? (
              <div className="py-12 text-center text-slate-400">No agent assessments generated yet.</div>
            ) : (
              assessments.map((a, idx) => (
                <div key={idx} className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                    <div className="flex items-center gap-2">
                      {getAgentIcon(a.agentType)}
                      <h4 className="font-bold text-white">{a.agentName}</h4>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-cyan-400 font-bold">
                      Confidence: {(a.confidenceScore * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400">TOOLS EXECUTED:</span>
                    <div className="flex flex-wrap gap-1">
                      {a.toolsExecuted.map((t, tidx) => (
                        <span key={tidx} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300 font-mono">
                          ⚡ {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400">FINDINGS:</span>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-300">
                      {a.findings.map((f, fidx) => (
                        <li key={fidx}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400">RECOMMENDED ACTIONS:</span>
                    <ul className="space-y-1 text-[11px] text-slate-200">
                      {a.recommendedActions.map((act, aidx) => (
                        <li key={aidx} className="flex items-start gap-1.5">
                          <span className="text-emerald-400">›</span>
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: ORCHESTRATOR REASONING & PLAN */}
        {activeTab === 'REASONING' && (
          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg space-y-3 text-[11px]">
            <div>
              <span className="text-[10px] font-bold text-cyan-400 block mb-1">AUTONOMOUS GOAL</span>
              <p className="text-white font-bold bg-slate-900 p-2 rounded border border-slate-800">
                {selectedIncident?.orchestratorPlan?.goal || 'Coordinate VFSTR campus resources to neutralize hazards and evacuate personnel safely.'}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-bold text-cyan-400 block mb-1">SYNTHESIS & REASONING</span>
              <p className="text-slate-300 leading-relaxed bg-slate-900/60 p-2 rounded border border-slate-800/80">
                {selectedIncident?.orchestratorPlan?.reasoning || 'CERA Orchestrator runs continuous feedback loop: Observe telemetry → Formulate plan → Delegate to 5 specialized agents → Verify with Dijkstra route engine → Request Human Authorization → Dispatch.'}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-bold text-cyan-400 block mb-1">ACTIVE DELEGATIONS</span>
              <div className="space-y-1 text-slate-300">
                {selectedIncident?.orchestratorPlan?.delegations ? (
                  Object.entries(selectedIncident.orchestratorPlan.delegations).map(([k, v]) => (
                    <div key={k} className="p-1.5 rounded bg-slate-900 border border-slate-800 text-[10px]">
                      <span className="font-bold text-white uppercase">{k.replace('Task', '')}: </span>
                      <span className="text-slate-300">{v}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400">Standing by for next incident delegation.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
