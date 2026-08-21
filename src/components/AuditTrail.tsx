import React, { useState } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import { AuditEvent } from '../types/emergency';
import {
  FileSpreadsheet,
  Download,
  Filter,
  Shield,
  Activity,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Clock,
} from 'lucide-react';

export const AuditTrail: React.FC = () => {
  const { auditLogs, exportAuditLogs } = useEmergency();
  const [selectedCategory, setSelectedCategory] = useState<AuditEvent['category'] | 'ALL'>('ALL');

  const filteredLogs = auditLogs.filter(
    (l) => selectedCategory === 'ALL' || l.category === selectedCategory
  );

  const getCategoryBadge = (category: AuditEvent['category']) => {
    switch (category) {
      case 'INCIDENT':
        return <span className="px-1.5 py-0.2 rounded text-[9px] bg-red-950 text-red-400 border border-red-800">INCIDENT</span>;
      case 'AGENT':
        return <span className="px-1.5 py-0.2 rounded text-[9px] bg-cyan-950 text-cyan-400 border border-cyan-800">AGENT</span>;
      case 'RESOURCE':
        return <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800">RESOURCE</span>;
      case 'ROUTE':
        return <span className="px-1.5 py-0.2 rounded text-[9px] bg-amber-950 text-amber-400 border border-amber-800">ROUTE</span>;
      case 'APPROVAL':
        return <span className="px-1.5 py-0.2 rounded text-[9px] bg-purple-950 text-purple-400 border border-purple-800">APPROVAL</span>;
      case 'REPLAN':
        return <span className="px-1.5 py-0.2 rounded text-[9px] bg-orange-950 text-orange-400 border border-orange-800">RE-PLAN</span>;
      default:
        return <span className="px-1.5 py-0.2 rounded text-[9px] bg-slate-800 text-slate-400">SYSTEM</span>;
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/90 border border-slate-800 rounded-lg overflow-hidden font-mono text-xs shadow-xl">
      {/* Header & Export */}
      <div className="p-3 bg-slate-950 border-b border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <h3 className="font-bold text-white tracking-wider">IMMUTABLE OPERATIONS AUDIT TRAIL</h3>
          </div>
          <button
            onClick={exportAuditLogs}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded flex items-center gap-1.5 text-[10px] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {(['ALL', 'INCIDENT', 'AGENT', 'RESOURCE', 'ROUTE', 'APPROVAL', 'REPLAN'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                selectedCategory === cat
                  ? 'bg-cyan-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Log Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-slate-400">No audit events recorded yet.</div>
        ) : (
          filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-2.5 bg-slate-950/70 border border-slate-800/90 rounded-lg space-y-1 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">{log.timestamp}</span>
                  {getCategoryBadge(log.category)}
                  <span className="font-bold text-white">{log.actor}</span>
                </div>
                <span className="text-cyan-400 font-mono">{log.action}</span>
              </div>
              <p className="text-[11px] text-slate-300 pl-4 border-l-2 border-slate-700">
                {log.details}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
