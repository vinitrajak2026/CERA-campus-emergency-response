import React from 'react';
import {
  Flame,
  HeartPulse,
  ShieldAlert,
  CloudLightning,
  Car,
  Users,
  AlertCircle,
  Clock,
  MapPin,
  CheckCircle2,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { Incident, IncidentType, SeverityLevel } from '../types/emergency';

export const IncidentList: React.FC = () => {
  const {
    incidents,
    activeIncidentId,
    setActiveIncidentId,
    resolveIncident,
  } = useEmergency();

  const getIncidentIcon = (type: IncidentType) => {
    switch (type) {
      case 'FIRE':
        return <Flame className="w-4 h-4 text-red-500" />;
      case 'MEDICAL':
        return <HeartPulse className="w-4 h-4 text-emerald-400" />;
      case 'SECURITY':
        return <ShieldAlert className="w-4 h-4 text-amber-400" />;
      case 'WEATHER':
        return <CloudLightning className="w-4 h-4 text-sky-400" />;
      case 'ACCIDENT':
        return <Car className="w-4 h-4 text-orange-400" />;
      case 'CROWD':
        return <Users className="w-4 h-4 text-purple-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-slate-400" />;
    }
  };

  const getSeverityBadge = (severity: SeverityLevel) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-red-500/20 text-red-400 border border-red-500/50 font-bold animate-pulse';
      case 'HIGH':
        return 'bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold';
      case 'MEDIUM':
        return 'bg-sky-500/20 text-sky-400 border border-sky-500/40 font-bold';
      case 'LOW':
        return 'bg-slate-800 text-slate-300 border border-slate-700 font-bold';
    }
  };

  const criticalCount = incidents.filter(
    (i) => i.severity === 'CRITICAL' && i.status !== 'RESOLVED_SIMULATED' && i.status !== 'CLOSED'
  ).length;

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-lg flex flex-col h-full shadow-lg overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/90 flex justify-between items-center shrink-0">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Active Incidents
        </h2>
        {criticalCount > 0 ? (
          <span className="bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded text-[10px] font-bold tracking-wide">
            {criticalCount} CRITICAL
          </span>
        ) : (
          <span className="bg-slate-800 text-slate-400 px-2 py-0.5 rounded text-[10px] font-mono">
            {incidents.length} TOTAL
          </span>
        )}
      </div>

      {/* List Body */}
      {incidents.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-500">
          <Sparkles className="w-8 h-8 mb-2 text-slate-600 animate-pulse" />
          <p className="text-xs font-mono font-medium text-slate-400">NO ACTIVE EMERGENCIES</p>
          <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
            System is in standby readiness. Click "Report Incident" or trigger the Master Demo Walkthrough.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 max-h-[460px]">
          {incidents.map((inc) => {
            const isSelected = activeIncidentId === inc.id || (!activeIncidentId && incidents[0]?.id === inc.id);
            const isResolved = inc.status === 'RESOLVED_SIMULATED' || inc.status === 'CLOSED';
            const isCritical = inc.severity === 'CRITICAL' && !isResolved;

            return (
              <div
                key={inc.id}
                onClick={() => setActiveIncidentId(inc.id)}
                className={`p-3 rounded-md transition-all cursor-pointer relative ${
                  isCritical
                    ? 'bg-red-500/10 border border-red-500/50 shadow-sm'
                    : isResolved
                    ? 'bg-slate-800/30 border border-slate-800 opacity-65 hover:opacity-100'
                    : 'bg-slate-900/80 border border-slate-800 hover:border-slate-700'
                } ${isSelected ? 'ring-1 ring-slate-400/30' : ''}`}
              >
                {/* Header line */}
                <div className="flex justify-between items-start mb-1.5 gap-2">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-mono ${
                      isCritical
                        ? 'bg-red-600 text-white'
                        : isResolved
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-slate-800 text-slate-300 border border-slate-700'
                    }`}
                  >
                    #{inc.id}
                  </span>

                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-mono ${getSeverityBadge(
                      inc.severity
                    )}`}
                  >
                    {isResolved ? 'RESOLVED' : inc.severity}
                  </span>
                </div>

                {/* Title */}
                <div className="flex items-center gap-1.5 mt-1">
                  {getIncidentIcon(inc.type)}
                  <h3
                    className={`text-sm font-bold leading-tight ${
                      isResolved ? 'text-slate-400' : 'text-white'
                    }`}
                  >
                    {inc.title}
                  </h3>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {inc.description}
                </p>

                {/* Meta details & Assigned */}
                <div
                  className={`mt-2.5 pt-2 flex justify-between items-center text-[10px] border-t ${
                    isCritical
                      ? 'border-red-500/20'
                      : 'border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1 text-slate-400 font-mono">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    <span>{inc.location}</span>
                  </div>

                  {inc.status === 'DISPATCHED_SIMULATED' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        resolveIncident(inc.id);
                      }}
                      className="text-[10px] font-mono font-bold bg-emerald-700 hover:bg-emerald-600 px-2 py-1 rounded text-white cursor-pointer transition-colors shadow-sm"
                    >
                      Resolve
                    </button>
                  )}

                  {isResolved && (
                    <span className="text-slate-500 italic font-mono">Simulated Complete</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

