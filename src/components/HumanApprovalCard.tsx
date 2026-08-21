import React, { useState } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  Lock,
  Layers,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

export const HumanApprovalCard: React.FC = () => {
  const {
    activeApproval,
    approveAction,
    rejectAction,
    resources,
    selectedIncident,
  } = useEmergency();

  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!activeApproval) return null;

  const targetResList = resources.filter((r) =>
    activeApproval.targetResources.includes(r.id)
  );

  const handleApprove = async () => {
    setIsSubmitting(true);
    await approveAction(activeApproval.id, notes);
    setIsSubmitting(false);
    setNotes('');
  };

  const handleReject = async () => {
    setIsSubmitting(true);
    await rejectAction(activeApproval.id, notes || 'Rejected by operator');
    setIsSubmitting(false);
    setNotes('');
  };

  return (
    <div className="bg-slate-900 border-2 border-red-500/80 rounded-lg p-4 font-mono text-xs shadow-[0_0_20px_rgba(239,68,68,0.25)] animate-in fade-in zoom-in-95">
      {/* Header Banner */}
      <div className="flex items-center justify-between border-b border-red-500/40 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded bg-red-600/30 border border-red-500 text-red-400">
            <ShieldAlert className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] text-red-400 font-bold uppercase tracking-wider block">
              HUMAN-IN-THE-LOOP AUTHORIZATION GATEWAY
            </span>
            <h3 className="font-bold text-white text-sm tracking-wide">
              {activeApproval.title}
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] px-2 py-0.5 rounded bg-red-950 border border-red-600 text-red-300 font-bold">
            RISK: {activeApproval.riskLevel}
          </span>
          <span className="text-[10px] text-slate-400">Req at: {activeApproval.requestedAt}</span>
        </div>
      </div>

      {/* Rationale & Safety Safeguards */}
      <div className="bg-slate-950/80 border border-slate-800 rounded p-3 mb-3 space-y-1.5">
        <div className="text-slate-300">
          <span className="font-bold text-white">Proposed Strategy: </span>
          {activeApproval.reason}
        </div>
        <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
          <Lock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>Safety Safeguard: Autonomous agents have paused physical unit dispatch until human authorization is granted.</span>
        </div>
      </div>

      {/* Target Resource Deployment Checklist */}
      <div className="mb-3 space-y-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
          UNITS TO BE DISPATCHED ({targetResList.length})
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {targetResList.map((res) => (
            <div
              key={res.id}
              className="p-2 bg-slate-950 border border-slate-800 rounded flex items-center justify-between"
            >
              <div>
                <span className="font-bold text-white block">{res.name}</span>
                <span className="text-[10px] text-slate-400">{res.location}</span>
              </div>
              <div className="text-right">
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold block">
                  {res.status}
                </span>
                <span className="text-[9px] text-cyan-400 font-mono">{res.contactChannel}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Proposed Autonomous Multi-Agent Actions */}
      {activeApproval.proposedActions && activeApproval.proposedActions.length > 0 && (
        <div className="mb-3 p-2.5 bg-slate-950 border border-slate-800 rounded text-[11px] space-y-1">
          <span className="text-[10px] font-bold text-amber-400 uppercase block mb-1">
            PROPOSED ACTIONS & TWILIO TELEPHONY DISPATCH:
          </span>
          {activeApproval.proposedActions.map((action, idx) => (
            <div key={idx} className="flex items-center gap-1.5 text-slate-200">
              <ChevronRight className="w-3 h-3 text-cyan-400 shrink-0" />
              <span>{action}</span>
            </div>
          ))}
        </div>
      )}

      {/* Route & Evacuation Summary */}
      {selectedIncident?.currentRoute && (
        <div className="mb-3 p-2.5 bg-slate-950 border border-slate-800 rounded text-[11px]">
          <span className="text-[10px] font-bold text-cyan-400 uppercase block mb-1">
            AUTHORIZED EVACUATION & LOGISTICS CORRIDOR:
          </span>
          <div className="text-white font-mono flex items-center gap-1 flex-wrap">
            {selectedIncident.currentRoute.path.map((step, idx) => (
              <React.Fragment key={idx}>
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                  {step}
                </span>
                {idx < selectedIncident.currentRoute!.path.length - 1 && (
                  <span className="text-cyan-400 font-bold">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Operator Notes Input */}
      <div className="mb-3">
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Enter operator authorization notes (optional)..."
          className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 font-mono text-xs"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={handleApprove}
          disabled={isSubmitting}
          className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-emerald-900/30 text-xs"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>APPROVE & DISPATCH ALL UNITS</span>
        </button>

        <button
          onClick={handleReject}
          disabled={isSubmitting}
          className="py-2.5 px-4 bg-slate-800 hover:bg-red-950 hover:border-red-600 border border-slate-700 text-slate-300 hover:text-red-300 font-bold rounded flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs"
        >
          <XCircle className="w-4 h-4" />
          <span>REJECT PLAN</span>
        </button>
      </div>
    </div>
  );
};
