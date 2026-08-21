import React, { useState } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import { ResourceType, ResourceStatus } from '../types/emergency';
import {
  Shield,
  HeartPulse,
  Navigation,
  Wrench,
  Building,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Radio,
} from 'lucide-react';

export const ResourceMatrix: React.FC = () => {
  const { resources } = useEmergency();
  const [selectedType, setSelectedType] = useState<ResourceType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredResources = resources.filter((r) => {
    const matchesType = selectedType === 'ALL' || r.type === selectedType;
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.capabilities.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesType && matchesSearch;
  });

  const getStatusBadge = (status: ResourceStatus) => {
    switch (status) {
      case 'AVAILABLE':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AVAILABLE
          </span>
        );
      case 'ASSIGNED':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-400 border border-amber-800 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            ASSIGNED
          </span>
        );
      case 'BUSY':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-400 border border-red-800">
            BUSY
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400">
            OFFLINE
          </span>
        );
    }
  };

  const getTypeIcon = (type: ResourceType) => {
    switch (type) {
      case 'SECURITY':
        return <Shield className="w-4 h-4 text-blue-400" />;
      case 'MEDICAL':
        return <HeartPulse className="w-4 h-4 text-rose-400" />;
      case 'TRANSPORT':
        return <Navigation className="w-4 h-4 text-amber-400" />;
      case 'FACILITIES':
        return <Wrench className="w-4 h-4 text-orange-400" />;
      case 'SHELTER':
        return <Building className="w-4 h-4 text-emerald-400" />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/90 border border-slate-800 rounded-lg overflow-hidden font-mono text-xs shadow-xl">
      {/* Top Header & Search Bar */}
      <div className="p-3 bg-slate-950 border-b border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
            <h3 className="font-bold text-white tracking-wider">VFSTR RESOURCE READINESS MATRIX</h3>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
            {resources.filter((r) => r.status === 'AVAILABLE').length} / {resources.length} READY
          </span>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {(['ALL', 'SECURITY', 'MEDICAL', 'TRANSPORT', 'FACILITIES', 'SHELTER'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`px-2.5 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                selectedType === t
                  ? 'bg-red-600 text-white shadow'
                  : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Resource Cards */}
      <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {filteredResources.map((res) => (
          <div
            key={res.id}
            className={`p-3 rounded-lg border transition-all ${
              res.status === 'ASSIGNED'
                ? 'bg-amber-950/20 border-amber-800/80 shadow-[0_0_10px_rgba(245,158,11,0.15)]'
                : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-start justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded bg-slate-900 border border-slate-800">
                  {getTypeIcon(res.type)}
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs">{res.name}</h4>
                  <span className="text-[10px] text-slate-400 block">{res.location}</span>
                </div>
              </div>
              {getStatusBadge(res.status)}
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-2 pt-1 border-t border-slate-800/60">
              <span>Channel: <strong className="text-cyan-400">{res.contactChannel}</strong></span>
              {res.capacity && <span>Capacity: <strong className="text-white">{res.capacity} pax</strong></span>}
            </div>

            <div className="flex flex-wrap gap-1">
              {res.capabilities.map((cap, cidx) => (
                <span
                  key={cidx}
                  className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800"
                >
                  {cap}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
