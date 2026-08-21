import React, { useState } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import { MapNode, CampusResource } from '../types/emergency';
import {
  Navigation,
  Shield,
  Ambulance,
  Flame,
  AlertTriangle,
  Layers,
  Compass,
  CheckCircle2,
  XCircle,
  Radio,
  Building2,
  HeartPulse,
  Info,
} from 'lucide-react';

export const CommandMap: React.FC = () => {
  const {
    nodes,
    edges,
    resources,
    selectedIncident,
    toggleBlockNode,
  } = useEmergency();

  const [activeLayer, setActiveLayer] = useState<'ALL' | 'ROUTES' | 'RESOURCES' | 'HAZARDS'>('ALL');
  const [selectedNode, setSelectedNode] = useState<MapNode | null>(null);
  const [selectedResource, setSelectedResource] = useState<CampusResource | null>(null);

  const activeRoute = selectedIncident?.currentRoute;
  const altRoute = selectedIncident?.alternativeRoutes?.[0];

  // Helper to get coordinates
  const getNode = (id: string) => nodes.find((n) => n.id === id || n.name.toLowerCase() === id.toLowerCase());

  // Convert normalized 0-100 coordinates to SVG viewBox (1000 x 700)
  const toSvgX = (x: number) => (x / 100) * 920 + 40;
  const toSvgY = (y: number) => (y / 100) * 620 + 40;

  return (
    <div className="relative w-full h-full bg-slate-950 border border-slate-800 rounded-lg overflow-hidden flex flex-col select-none shadow-2xl">
      {/* Top Map Control Bar */}
      <div className="flex flex-wrap items-center justify-between px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 text-xs font-mono z-10 gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded bg-red-600/20 border border-red-500/40 text-red-400">
            <Compass className="w-3.5 h-3.5 animate-spin-slow" />
          </div>
          <div>
            <span className="font-bold text-white tracking-wide">VFSTR VADLAMUDI — TACTICAL GRID</span>
            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
              VFSTR Campus Route Simulation
            </span>
          </div>
        </div>

        {/* Layer Filters */}
        <div className="flex items-center gap-1 bg-slate-950/80 p-0.5 rounded border border-slate-800">
          {(['ALL', 'ROUTES', 'RESOURCES', 'HAZARDS'] as const).map((layer) => (
            <button
              key={layer}
              onClick={() => setActiveLayer(layer)}
              className={`px-2 py-0.5 text-[10px] font-bold rounded transition-colors cursor-pointer ${
                activeLayer === layer
                  ? 'bg-red-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {layer}
            </button>
          ))}
        </div>
      </div>

      {/* Main Map SVG Viewport */}
      <div className="relative flex-1 bg-[#090d16] overflow-hidden">
        {/* Subtle grid background */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #475569 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />

        <svg
          viewBox="0 0 1000 700"
          className="w-full h-full object-cover"
          style={{ minHeight: '380px' }}
        >
          <defs>
            {/* Pulsing hazard glow filter */}
            <filter id="hazardGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>

            {/* Glowing route line */}
            <filter id="routeGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>

            {/* Diagonal striped hazard pattern */}
            <pattern id="hazardStripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="4" height="8" fill="#ef4444" opacity="0.6" />
              <rect x="4" width="4" height="8" fill="#7f1d1d" opacity="0.8" />
            </pattern>
          </defs>

          {/* ======================================================== */}
          {/* 1. CAMPUS GEOGRAPHY / ZONES / LANDMARKS */}
          {/* ======================================================== */}

          {/* State Highway 261 Boundary Road */}
          <path
            d="M 60 700 L 90 400 L 140 200 L 180 20"
            fill="none"
            stroke="#334155"
            strokeWidth="28"
            strokeLinecap="round"
            opacity="0.3"
          />
          <path
            d="M 60 700 L 90 400 L 140 200 L 180 20"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1.5"
            strokeDasharray="8 8"
            opacity="0.4"
          />
          <text x="75" y="550" fill="#64748b" fontSize="10" fontFamily="monospace" transform="rotate(-78 75 550)">
            STATE HIGHWAY 261 (GUNTUR - TENALI ARTERIAL)
          </text>

          {/* Vignan Pond / Lake (North-West) */}
          <path
            d="M 180 140 C 240 120, 280 180, 240 220 C 200 250, 160 210, 180 140 Z"
            fill="#082f49"
            stroke="#0284c7"
            strokeWidth="1.5"
            opacity="0.6"
          />
          <text x="210" y="180" fill="#38bdf8" fontSize="10" fontFamily="monospace" textAnchor="middle" opacity="0.8">
            ≈ Vignan Pond ≈
          </text>

          {/* Lara Playground / Main Ground (South) */}
          <rect
            x="400"
            y="480"
            width="220"
            height="150"
            rx="20"
            fill="#064e3b"
            stroke="#059669"
            strokeWidth="1.5"
            opacity="0.35"
          />
          {/* Running Track Oval */}
          <ellipse cx="510" cy="555" rx="90" ry="50" fill="none" stroke="#10b981" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
          {/* Helipad Marker */}
          <circle cx="510" cy="555" r="16" fill="#047857" stroke="#34d399" strokeWidth="1.5" opacity="0.7" />
          <text x="510" y="560" fill="#ffffff" fontSize="12" fontWeight="bold" fontFamily="monospace" textAnchor="middle">H</text>
          <text x="510" y="610" fill="#a7f3d0" fontSize="9" fontFamily="monospace" textAnchor="middle">
            Vignan's Lara Playground (Helipad & Open Evac)
          </text>

          {/* U-Block Architectural Footprint (U-Shaped polygon) */}
          <path
            d="M 220 310 L 340 310 L 340 430 L 300 430 L 300 350 L 260 350 L 260 430 L 220 430 Z"
            fill="#1e1b4b"
            stroke="#6366f1"
            strokeWidth="1.5"
            opacity="0.5"
          />
          <text x="280" y="380" fill="#a5b4fc" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            VIGNAN U-BLOCK
          </text>

          {/* Health Center Building Outline */}
          <rect x="720" y="190" width="130" height="90" rx="8" fill="#4c0519" stroke="#f43f5e" strokeWidth="1.5" opacity="0.5" />
          <text x="785" y="240" fill="#fda4af" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            HEALTH CENTER
          </text>

          {/* NTR Library Outline */}
          <rect x="420" y="190" width="120" height="85" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" opacity="0.6" />
          <text x="480" y="235" fill="#cbd5e1" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            NTR LIBRARY
          </text>

          {/* Auditorium Outline */}
          <rect x="680" y="440" width="130" height="95" rx="8" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" opacity="0.5" />
          <text x="745" y="490" fill="#fde68a" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            AUDITORIUM SHELTER
          </text>

          {/* Visvesvaraya Block Outline */}
          <rect x="580" y="290" width="110" height="80" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1.5" opacity="0.6" />
          <text x="635" y="335" fill="#94a3b8" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            VISVESVARAYA BLK
          </text>

          {/* ======================================================== */}
          {/* 2. CAMPUS ROADS / EDGES */}
          {/* ======================================================== */}
          {edges.map((edge, idx) => {
            const n1 = getNode(edge.from);
            const n2 = getNode(edge.to);
            if (!n1 || !n2) return null;

            const x1 = toSvgX(n1.coordinates.x);
            const y1 = toSvgY(n1.coordinates.y);
            const x2 = toSvgX(n2.coordinates.x);
            const y2 = toSvgY(n2.coordinates.y);

            return (
              <g key={idx}>
                {/* Road Base */}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={edge.isBlocked ? '#7f1d1d' : '#1e293b'}
                  strokeWidth={edge.isBlocked ? 10 : 8}
                  strokeLinecap="round"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={edge.isBlocked ? '#ef4444' : '#334155'}
                  strokeWidth={edge.isBlocked ? 4 : 2}
                  strokeDasharray={edge.isBlocked ? '6 6' : undefined}
                />
              </g>
            );
          })}

          {/* ======================================================== */}
          {/* 3. ACTIVE EVACUATION ROUTE OVERLAY */}
          {/* ======================================================== */}
          {(activeLayer === 'ALL' || activeLayer === 'ROUTES') && activeRoute && activeRoute.path.length > 1 && (
            <g>
              {/* Glowing underlay */}
              <polyline
                points={activeRoute.path
                  .map((pId) => {
                    const n = getNode(pId);
                    return n ? `${toSvgX(n.coordinates.x)},${toSvgY(n.coordinates.y)}` : '';
                  })
                  .filter(Boolean)
                  .join(' ')}
                fill="none"
                stroke="#06b6d4"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#routeGlow)"
                opacity="0.8"
              />
              {/* Animated running pulse */}
              <polyline
                points={activeRoute.path
                  .map((pId) => {
                    const n = getNode(pId);
                    return n ? `${toSvgX(n.coordinates.x)},${toSvgY(n.coordinates.y)}` : '';
                  })
                  .filter(Boolean)
                  .join(' ')}
                fill="none"
                stroke="#ffffff"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="8 8"
                className="animate-route-dash"
              />
            </g>
          )}

          {/* Alternative Reroute Overlay */}
          {(activeLayer === 'ALL' || activeLayer === 'ROUTES') && altRoute && altRoute.path.length > 1 && (
            <g>
              <polyline
                points={altRoute.path
                  .map((pId) => {
                    const n = getNode(pId);
                    return n ? `${toSvgX(n.coordinates.x)},${toSvgY(n.coordinates.y)}` : '';
                  })
                  .filter(Boolean)
                  .join(' ')}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="6 6"
                opacity="0.75"
              />
            </g>
          )}

          {/* ======================================================== */}
          {/* 4. MAP NODES & INTERACTIVE MARKERS */}
          {/* ======================================================== */}
          {nodes.map((node) => {
            const cx = toSvgX(node.coordinates.x);
            const cy = toSvgY(node.coordinates.y);
            const isIncidentSite = selectedIncident?.location.toLowerCase().includes(node.id.toLowerCase());
            const isBlocked = node.isBlocked;

            return (
              <g
                key={node.id}
                className="cursor-pointer group"
                onClick={() => setSelectedNode(node)}
              >
                {/* Highlight halo on hover/select */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isIncidentSite ? 28 : isBlocked ? 22 : 18}
                  fill={isIncidentSite ? '#ef4444' : isBlocked ? '#991b1b' : '#0f172a'}
                  fillOpacity={isIncidentSite ? 0.35 : 0.2}
                  stroke={isIncidentSite ? '#ef4444' : isBlocked ? '#ef4444' : '#475569'}
                  strokeWidth="1.5"
                  className={isIncidentSite ? 'animate-ping' : ''}
                />

                {/* Main Node Body */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isIncidentSite ? 14 : isBlocked ? 12 : 9}
                  fill={
                    isIncidentSite
                      ? '#dc2626'
                      : isBlocked
                      ? '#7f1d1d'
                      : node.type === 'MEDICAL'
                      ? '#e11d48'
                      : node.type === 'SHELTER'
                      ? '#059669'
                      : node.type === 'GATE'
                      ? '#0284c7'
                      : node.type === 'JUNCTION'
                      ? '#d97706'
                      : '#334155'
                  }
                  stroke={isIncidentSite ? '#ffffff' : isBlocked ? '#fca5a5' : '#64748b'}
                  strokeWidth="2"
                />

                {/* Node Icons / Glyphs */}
                {isIncidentSite ? (
                  <text x={cx} y={cy + 4} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">🚨</text>
                ) : isBlocked ? (
                  <text x={cx} y={cy + 4} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">✕</text>
                ) : (
                  <circle cx={cx} cy={cy} r="3" fill="#ffffff" opacity="0.9" />
                )}

                {/* Node Label */}
                <text
                  x={cx}
                  y={cy + 22}
                  textAnchor="middle"
                  fill={isIncidentSite ? '#f87171' : isBlocked ? '#fca5a5' : '#cbd5e1'}
                  fontSize="10"
                  fontWeight={isIncidentSite || isBlocked ? 'bold' : 'normal'}
                  fontFamily="monospace"
                  className="pointer-events-none drop-shadow"
                >
                  {node.id}
                </text>
              </g>
            );
          })}

          {/* ======================================================== */}
          {/* 5. RESOURCE LIVE POSITION BEACONS */}
          {/* ======================================================== */}
          {(activeLayer === 'ALL' || activeLayer === 'RESOURCES') &&
            resources.map((res) => {
              const rx = toSvgX(res.coordinates.x) + (res.type === 'MEDICAL' ? 12 : -12);
              const ry = toSvgY(res.coordinates.y) - 10;
              const isAssigned = res.status === 'ASSIGNED';

              return (
                <g
                  key={res.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedResource(res)}
                >
                  <rect
                    x={rx - 16}
                    y={ry - 9}
                    width="32"
                    height="18"
                    rx="4"
                    fill={isAssigned ? '#f59e0b' : res.status === 'AVAILABLE' ? '#10b981' : '#64748b'}
                    stroke="#ffffff"
                    strokeWidth="1"
                  />
                  <text
                    x={rx}
                    y={ry + 4}
                    fill="#ffffff"
                    fontSize="8"
                    fontWeight="bold"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {res.id}
                  </text>
                </g>
              );
            })}
        </svg>

        {/* Legend Panel */}
        <div className="absolute bottom-2.5 left-2.5 bg-slate-900/95 border border-slate-800 rounded p-2.5 text-[10px] font-mono space-y-1.5 backdrop-blur-sm z-10">
          <span className="text-[11px] font-bold text-white block border-b border-slate-800 pb-1">
            Map Legend
          </span>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-300">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
              <span>Incident Site</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Available Unit</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-1 bg-cyan-400" />
              <span>Safe Corridor</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-1 bg-amber-500 border-b border-dashed" />
              <span>Detour Route</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-red-950 border border-red-500 text-red-400 text-[8px] flex items-center justify-center font-bold">✕</span>
              <span>Blocked Hazard</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-emerald-950 border border-emerald-500 text-emerald-400 text-[8px] flex items-center justify-center font-bold">H</span>
              <span>Shelter / Evac</span>
            </div>
          </div>
        </div>

        {/* Node Inspection Popover Modal */}
        {selectedNode && (
          <div className="absolute top-3 right-3 w-72 bg-slate-900/95 border border-slate-700 rounded-lg shadow-2xl p-3.5 text-xs font-mono z-20 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-800 pb-2 mb-2.5">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">{selectedNode.zone || 'VFSTR Zone'}</span>
                <h4 className="font-bold text-white text-sm">{selectedNode.name}</h4>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-slate-400 hover:text-white p-0.5"
              >
                ✕
              </button>
            </div>

            <p className="text-[11px] text-slate-300 mb-3">{selectedNode.description}</p>

            <div className="space-y-1.5 text-[11px] mb-3">
              <div className="flex justify-between">
                <span className="text-slate-400">Status:</span>
                <span className={`font-bold ${selectedNode.isBlocked ? 'text-red-400' : 'text-emerald-400'}`}>
                  {selectedNode.isBlocked ? '⛔ BLOCKED' : '✓ CLEAR / OPEN'}
                </span>
              </div>
              {selectedNode.blockReason && (
                <div className="text-[10px] text-red-300 bg-red-950/60 p-1.5 rounded border border-red-800">
                  Reason: {selectedNode.blockReason}
                </div>
              )}
            </div>

            {/* Roadblock Simulation Toggle */}
            <button
              onClick={() => {
                toggleBlockNode(selectedNode.id, 'Simulated Corridor Obstruction');
                setSelectedNode((prev) => (prev ? { ...prev, isBlocked: !prev.isBlocked } : null));
              }}
              className={`w-full py-1.5 px-3 rounded font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                selectedNode.isBlocked
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-red-600 hover:bg-red-500 text-white'
              }`}
            >
              {selectedNode.isBlocked ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Clear & Unblock Corridor</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Simulate Roadblock at Node</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Resource Inspection Popover Modal */}
        {selectedResource && (
          <div className="absolute top-3 left-3 w-64 bg-slate-900/95 border border-slate-700 rounded-lg shadow-2xl p-3 text-xs font-mono z-20">
            <div className="flex items-start justify-between border-b border-slate-800 pb-1.5 mb-2">
              <div>
                <span className="text-[10px] text-slate-400 uppercase">{selectedResource.type}</span>
                <h4 className="font-bold text-white">{selectedResource.name}</h4>
              </div>
              <button onClick={() => setSelectedResource(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-1 text-[11px] mb-2 text-slate-300">
              <div>Location: <span className="text-white">{selectedResource.location}</span></div>
              <div>Status: <span className={`font-bold ${selectedResource.status === 'AVAILABLE' ? 'text-emerald-400' : 'text-amber-400'}`}>{selectedResource.status}</span></div>
              <div>Channel: <span className="text-cyan-400">{selectedResource.contactChannel}</span></div>
            </div>
            <div className="text-[10px] text-slate-400">
              Capabilities: {selectedResource.capabilities.join(', ')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
