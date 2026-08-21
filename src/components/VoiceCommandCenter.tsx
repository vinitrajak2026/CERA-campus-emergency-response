import React, { useState, useEffect, useRef } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import {
  geminiLiveService,
  LiveVoiceStatus,
  AudioInputDevice,
  DetailedVoiceError,
} from '../services/geminiLiveService';
import { geminiTTSService, CERA_VOICE_NAME } from '../services/geminiTTSService';
import { agentService } from '../services/agentService';
import {
  Mic,
  MicOff,
  Radio,
  Volume2,
  VolumeX,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Shield,
  Activity,
  Terminal,
  Zap,
  ChevronDown,
  ChevronUp,
  Cpu,
  RefreshCw,
  Sliders,
  Settings,
  HelpCircle,
} from 'lucide-react';

export const VoiceCommandCenter: React.FC = () => {
  const {
    incidents,
    selectedIncident,
    resources,
    nodes,
    reportIncident,
    toggleBlockNode,
    resolveIncident: resolveInc,
    playVoiceBriefing,
    runFullDemo,
    orchestratorState,
    toolLogs,
  } = useEmergency();

  const [voiceStatus, setVoiceStatus] = useState<LiveVoiceStatus>('MICROPHONE READY');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Microphone ready. Click START VOICE or select an audio device.'
  );
  const [userTranscript, setUserTranscript] = useState<string>('');
  const [ceraTranscript, setCeraTranscript] = useState<string>(
    "Hi, I'm CERA, your Campus Emergency Assistant for VFSTR Vadlamudi. Speak naturally in English, Hindi, or Hinglish."
  );
  const [audioInLevel, setAudioInLevel] = useState<number>(0);
  const [detailedError, setDetailedError] = useState<DetailedVoiceError | null>(null);
  const [isDebugOpen, setIsDebugOpen] = useState<boolean>(false);
  const [activeAgentName, setActiveAgentName] = useState<string>('Orchestrator');
  const [lastExecutedTool, setLastExecutedTool] = useState<string>('standby');
  const [audioDevices, setAudioDevices] = useState<AudioInputDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [geminiLiveState, setGeminiLiveState] = useState<'CONNECTED' | 'DISCONNECTED' | 'ERROR' | 'FALLBACK'>('CONNECTED');
  const [browserPermState, setBrowserPermState] = useState<string>('CHECKING');

  const levelCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Check browser permissions and device list on mount
  useEffect(() => {
    // 1. Enumerate devices
    geminiLiveService.enumerateDevices().then((devices) => {
      setAudioDevices(devices);
      if (devices.length > 0) {
        setSelectedDeviceId(devices[0].deviceId);
      }
    });

    // 2. Query browser permission state if supported
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'microphone' as any })
        .then((permissionStatus) => {
          setBrowserPermState(permissionStatus.state.toUpperCase());
          permissionStatus.onchange = () => {
            setBrowserPermState(permissionStatus.state.toUpperCase());
          };
        })
        .catch(() => {
          setBrowserPermState('AVAILABLE');
        });
    } else {
      setBrowserPermState('UNKNOWN');
    }
  }, []);

  // Monitor latest tool executions
  useEffect(() => {
    if (toolLogs.length > 0) {
      const latest = toolLogs[0];
      setLastExecutedTool(`${latest.agentRole} -> ${latest.toolName}`);
      setActiveAgentName(latest.agentRole);
    }
  }, [toolLogs]);

  // Visualizer Animation
  useEffect(() => {
    let animId: number;
    const canvas = levelCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isListening = voiceStatus === 'LISTENING';
      const isSpeaking = voiceStatus === 'CERA SPEAKING';

      const barCount = 22;
      const barWidth = canvas.width / barCount - 2;

      for (let i = 0; i < barCount; i++) {
        let height = 3;
        if (isListening) {
          const wave = Math.sin(Date.now() * 0.009 + i * 0.45) * 0.5 + 0.5;
          height = Math.max(3, audioInLevel * canvas.height * wave * 1.4);
        } else if (isSpeaking) {
          const wave = Math.sin(Date.now() * 0.016 + i * 0.6) * 0.5 + 0.5;
          height = Math.max(5, wave * canvas.height * 0.85);
        }

        const x = i * (barWidth + 2);
        const y = (canvas.height - height) / 2;

        if (isListening) {
          ctx.fillStyle = audioInLevel > 0.4 ? '#ef4444' : '#10b981';
        } else if (isSpeaking) {
          ctx.fillStyle = '#ec4899';
        } else {
          ctx.fillStyle = '#334155';
        }

        ctx.fillRect(x, y, barWidth, height);
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [voiceStatus, audioInLevel]);

  // Handle device switch
  const handleDeviceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    setSelectedDeviceId(newId);
    geminiLiveService.setSelectedDeviceId(newId);
    if (voiceStatus === 'LISTENING') {
      geminiLiveService.stopVoiceSession();
      setTimeout(() => {
        handleStartVoice();
      }, 300);
    }
  };

  // Start Voice Session with full error diagnostics
  const handleStartVoice = async () => {
    setDetailedError(null);

    const success = await geminiLiveService.startVoiceSession({
      onStatusChange: (status, msg) => {
        setVoiceStatus(status);
        if (msg) setStatusMessage(msg);
      },
      onUserTranscript: (text) => {
        setUserTranscript(text);
      },
      onCeraTranscript: (text) => {
        setCeraTranscript(text);
      },
      onAudioLevel: (level) => {
        setAudioInLevel(level);
      },
      onInterrupted: () => {
        setVoiceStatus('INTERRUPTED');
        setStatusMessage('User speaking... Interrupted CERA output.');
      },
      onIncidentReported: async (text) => {
        await handleVoiceCommandOrIncident(text);
      },
      onError: (err) => {
        setDetailedError(err);
      },
      onDevicesUpdated: (devs) => {
        setAudioDevices(devs);
      },
      onGeminiLiveStatus: (status) => {
        setGeminiLiveState(status);
      },
    });

    if (success) {
      setDetailedError(null);
      geminiTTSService.speak(
        'CERA voice system online. I am listening for your campus emergency report.',
        {
          onStart: () => setVoiceStatus('CERA SPEAKING'),
          onEnd: () => setVoiceStatus('LISTENING'),
        }
      );
    }
  };

  // Stop Voice Session
  const handleStopVoice = () => {
    geminiLiveService.stopVoiceSession();
    setVoiceStatus('MICROPHONE READY');
    setStatusMessage('Voice system stopped.');
  };

  // Trigger Voice Demo
  const handleVoiceDemo = async () => {
    setDetailedError(null);

    await geminiLiveService.triggerVoiceDemo(async () => {
      setTimeout(async () => {
        const sampleSpeech =
          'U Block mein fire hai aur do students injured hain.';
        setUserTranscript(sampleSpeech);
        await handleVoiceCommandOrIncident(sampleSpeech);
      }, 1500);
    });
  };

  // Central Dispatcher for Spoken Intents and Emergency Reports
  const handleVoiceCommandOrIncident = async (speechText: string) => {
    if (!speechText || speechText.trim().length === 0) return;

    setActiveAgentName('Orchestrator');
    setVoiceStatus('PROCESSING');
    setStatusMessage('Analyzing intent and coordinating specialized agents...');

    try {
      const intent = await agentService.parseVoiceCommand(speechText, {
        incidents,
        blockedLocations: nodes.filter((n) => n.isBlocked).map((n) => n.id),
      });

      // 1. Spoken feedback from CERA
      setCeraTranscript(intent.spokenResponse);
      geminiTTSService.speak(intent.spokenResponse, {
        onStart: () => setVoiceStatus('CERA SPEAKING'),
        onEnd: () => setVoiceStatus('LISTENING'),
      });

      // 2. Action routing to existing CERA workflows
      switch (intent.action) {
        case 'REPORT_INCIDENT':
          await reportIncident({ text: speechText });
          break;

        case 'START_DEMO':
        case 'START_RESPONSE':
          await runFullDemo();
          break;

        case 'BLOCK_LOCATION':
          if (intent.targetLocation) {
            const nodeToBlock = nodes.find(
              (n) =>
                n.name.toLowerCase().includes(intent.targetLocation!.toLowerCase()) ||
                n.id.toLowerCase().includes(intent.targetLocation!.toLowerCase())
            );
            if (nodeToBlock) {
              await toggleBlockNode(nodeToBlock.id, 'Reported blocked via voice');
            }
          }
          break;

        case 'REPLAN_ROUTE':
          if (selectedIncident) {
            await toggleBlockNode('gate2', 'Voice command obstruction');
          }
          break;

        case 'READ_BRIEFING':
          await playVoiceBriefing();
          break;

        case 'RESOLVE_INCIDENT':
          if (selectedIncident) {
            await resolveInc(selectedIncident.id);
          } else if (incidents.length > 0) {
            await resolveInc(incidents[0].id);
          }
          break;

        case 'STOP_VOICE':
          handleStopVoice();
          break;

        default:
          await reportIncident({ text: speechText });
          break;
      }
    } catch (e) {
      console.error('Voice command execution notice:', e);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 font-mono text-xs shadow-2xl space-y-4">
      {/* Top Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-pink-950/80 border border-pink-700/60 flex items-center justify-center text-pink-400">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-white text-sm tracking-wide">
                VOICE COMMAND CENTER
              </h2>
              <span className="text-[10px] px-2 py-0.5 rounded bg-pink-950/90 text-pink-300 border border-pink-800/80 font-bold">
                CERA LIVE AUDIO
              </span>
              {geminiLiveState === 'FALLBACK' && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-yellow-950 text-yellow-300 border border-yellow-800">
                  HYBRID CLOUD MODE
                </span>
              )}
            </div>
            <span className="text-[10px] text-slate-400">
              Gemini Live API • Multilingual Voice Operations • VFSTR Vadlamudi
            </span>
          </div>
        </div>

        {/* Action Controls & Device Dropdown */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Audio Input Device Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
            <Mic className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <select
              value={selectedDeviceId}
              onChange={handleDeviceChange}
              className="bg-transparent text-slate-200 text-[11px] focus:outline-none cursor-pointer max-w-[170px] truncate"
              title="Select Microphone Hardware Device"
            >
              {audioDevices.length > 0 ? (
                audioDevices.map((dev) => (
                  <option key={dev.deviceId} value={dev.deviceId} className="bg-slate-900 text-white">
                    {dev.label || 'Default Microphone'}
                  </option>
                ))
              ) : (
                <option value="" className="bg-slate-900 text-white">
                  Default Microphone
                </option>
              )}
            </select>
          </div>

          {/* Start / Stop Button */}
          {voiceStatus !== 'LISTENING' && voiceStatus !== 'PROCESSING' ? (
            <button
              onClick={handleStartVoice}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-lg shadow-emerald-950"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>START VOICE</span>
            </button>
          ) : (
            <button
              onClick={handleStopVoice}
              className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-lg shadow-red-950 animate-pulse"
            >
              <MicOff className="w-3.5 h-3.5" />
              <span>STOP</span>
            </button>
          )}

          <button
            onClick={handleVoiceDemo}
            className="px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-lg shadow-pink-950"
            title="Run interactive Voice Demo"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>VOICE DEMO</span>
          </button>
        </div>
      </div>

      {/* Main Grid: CERA Avatar + Live Waveform & Status + Transcript */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Left: Original Anime-Inspired CERA Character Avatar */}
        <div className="md:col-span-3 flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 text-center relative overflow-hidden">
          <div className="relative mb-2">
            {/* Ambient Aura Ring */}
            <div
              className={`w-20 h-20 rounded-full border-2 transition-all duration-500 flex items-center justify-center relative ${
                voiceStatus === 'CERA SPEAKING'
                  ? 'border-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.5)] scale-105'
                  : voiceStatus === 'LISTENING'
                  ? 'border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.5)] animate-pulse'
                  : voiceStatus === 'INTERRUPTED'
                  ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.6)]'
                  : 'border-cyan-700/60'
              }`}
            >
              {/* Original Mature Futuristic Anime Avatar Icon */}
              <div className="w-16 h-16 rounded-full bg-gradient-to-b from-slate-800 to-slate-900 flex items-center justify-center overflow-hidden border border-slate-700">
                <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none">
                  {/* Anime Hair Outline */}
                  <path
                    d="M14 26C14 14 22 8 32 8C42 8 50 14 50 26C50 36 46 44 46 44L42 36C40 40 38 48 38 48L32 44L26 48C26 48 24 40 22 36L18 44C18 44 14 36 14 26Z"
                    fill="#38bdf8"
                    opacity="0.85"
                  />
                  {/* Face Base */}
                  <path
                    d="M20 25C20 33 25 41 32 41C39 41 44 33 44 25C44 18 39 16 32 16C25 16 20 18 20 25Z"
                    fill="#fed7aa"
                  />
                  {/* Anime Eyes */}
                  <ellipse cx="26" cy="25" rx="2.5" ry="3.5" fill="#0369a1" />
                  <ellipse cx="38" cy="25" rx="2.5" ry="3.5" fill="#0369a1" />
                  <circle cx="25.2" cy="23.8" r="1" fill="#ffffff" />
                  <circle cx="37.2" cy="23.8" r="1" fill="#ffffff" />
                  {/* Soft Blush */}
                  <ellipse cx="22" cy="29" rx="2.5" ry="1.2" fill="#f43f5e" opacity="0.4" />
                  <ellipse cx="42" cy="29" rx="2.5" ry="1.2" fill="#f43f5e" opacity="0.4" />
                  {/* Animated Speaking Mouth */}
                  {voiceStatus === 'CERA SPEAKING' ? (
                    <path
                      d="M30 33Q32 37 34 33"
                      stroke="#e11d48"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  ) : (
                    <path
                      d="M30 34Q32 35 34 34"
                      stroke="#94a3b8"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  )}
                  {/* Futuristic Headset */}
                  <path
                    d="M17 24C17 18 22 13 32 13C42 13 47 18 47 24"
                    stroke="#ec4899"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <rect x="14" y="22" width="4" height="8" rx="2" fill="#ec4899" />
                  <rect x="46" y="22" width="4" height="8" rx="2" fill="#ec4899" />
                  <path d="M48 28L42 34" stroke="#ec4899" strokeWidth="1.5" />
                </svg>
              </div>

              {/* Status Indicator Dot */}
              <div
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-900 ${
                  voiceStatus === 'LISTENING'
                    ? 'bg-emerald-500 animate-ping'
                    : voiceStatus === 'CERA SPEAKING'
                    ? 'bg-pink-500'
                    : voiceStatus === 'PROCESSING'
                    ? 'bg-amber-500'
                    : 'bg-cyan-500'
                }`}
              />
            </div>
          </div>

          <span className="font-bold text-white text-xs block">CERA (Airi)</span>
          <span className="text-[9px] text-pink-300/80 font-mono">
            Voice: {CERA_VOICE_NAME} • VFSTR Core
          </span>
        </div>

        {/* Center & Right: Live Status, Audio Waves & Speech Transcripts */}
        <div className="md:col-span-9 space-y-3">
          {/* Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800">
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1.5 ${
                  voiceStatus === 'LISTENING'
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800 animate-pulse'
                    : voiceStatus === 'CERA SPEAKING'
                    ? 'bg-pink-950 text-pink-300 border border-pink-800'
                    : voiceStatus === 'PROCESSING'
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : voiceStatus === 'INTERRUPTED'
                    ? 'bg-orange-950 text-orange-300 border border-orange-800'
                    : voiceStatus === 'ERROR'
                    ? 'bg-red-950 text-red-300 border border-red-800'
                    : 'bg-slate-900 text-cyan-300 border border-slate-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-current" />
                <span>● {voiceStatus}</span>
              </span>

              <span className="text-[11px] text-slate-300 truncate max-w-md">
                {statusMessage}
              </span>
            </div>

            {/* Audio Waveform Canvas */}
            <div className="w-32 h-6 bg-slate-900/90 rounded border border-slate-800 flex items-center px-1">
              <canvas
                ref={levelCanvasRef}
                width={120}
                height={20}
                className="w-full h-full"
              />
            </div>
          </div>

          {/* Diagnostic Error Banner with precise causes (Never falsely blames permission) */}
          {detailedError && (
            <div className="p-3 rounded-lg bg-red-950/90 border border-red-700 text-red-200 space-y-2 animate-in fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-xs block text-red-100">
                      {detailedError.message}
                    </span>
                    <span className="text-[10px] text-red-300/80 font-mono">
                      Error Name: [{detailedError.name}] • Type: {detailedError.type}
                    </span>
                  </div>
                </div>
                <span className="text-[9px] text-red-400 font-mono shrink-0">
                  {detailedError.timestamp}
                </span>
              </div>

              <p className="text-[11px] text-amber-200/90 bg-slate-950/60 p-2 rounded border border-red-800/60">
                💡 <span className="font-semibold">Troubleshooting:</span> {detailedError.suggestion}
              </p>

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={handleStartVoice}
                  className="px-3 py-1 bg-red-800 hover:bg-red-700 text-white rounded text-[10px] font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors shadow"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>TRY AGAIN</span>
                </button>
              </div>
            </div>
          )}

          {/* Live Transcription Display */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* User Speech Stream */}
            <div className="p-2.5 bg-slate-950 rounded-lg border border-cyan-900/60 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-cyan-400 flex items-center gap-1">
                  <Mic className="w-3 h-3" />
                  USER VOICE INPUT (STREAMING)
                </span>
                <span className="text-[9px] text-slate-500 font-mono">EN / HI / HINGLISH</span>
              </div>
              <p className="text-white text-xs min-h-[38px] bg-slate-900/80 p-2 rounded border border-slate-800 font-sans">
                {userTranscript ? (
                  `"${userTranscript}"`
                ) : (
                  <span className="text-slate-500 italic">
                    Say "U Block mein fire hai..." or "Where is the ambulance?"
                  </span>
                )}
              </p>
            </div>

            {/* CERA Spoken Output */}
            <div className="p-2.5 bg-slate-950 rounded-lg border border-pink-900/60 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-pink-400 flex items-center gap-1">
                  <Volume2 className="w-3 h-3" />
                  CERA AI RESPONSE
                </span>
                {geminiTTSService.getIsSpeaking() && (
                  <button
                    onClick={() => geminiLiveService.handleUserInterruption()}
                    className="text-[9px] px-2 py-0.5 rounded bg-pink-950 text-pink-300 border border-pink-800 hover:bg-pink-900 cursor-pointer transition-colors"
                  >
                    Interrupt
                  </button>
                )}
              </div>
              <p className="text-pink-100 text-xs min-h-[38px] bg-slate-900/80 p-2 rounded border border-slate-800 font-sans">
                "{ceraTranscript}"
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Spoken Voice Commands Bar */}
      <div className="pt-2 border-t border-slate-800 space-y-1.5">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
          Spoken Voice Commands (Say aloud or Click to test):
        </span>
        <div className="flex flex-wrap gap-1.5">
          {[
            {
              label: 'U Block Fire & Casualties',
              text: 'There is a fire in U Block and two students are injured.',
              tag: 'EMERGENCY',
            },
            {
              label: 'Hinglish U-Block Report',
              text: 'U Block mein fire hai aur do students injured hain.',
              tag: 'HINGLISH',
            },
            {
              label: 'Where is Ambulance?',
              text: 'Where is the ambulance?',
              tag: 'RESOURCE',
            },
            {
              label: 'Is Route Safe?',
              text: 'Is the evacuation route safe?',
              tag: 'ROUTE',
            },
            {
              label: 'Block Gate 2 Corridor',
              text: 'Block Gate 2 because of crowd obstruction.',
              tag: 'REPLAN',
            },
            {
              label: 'Recalculate Route',
              text: 'Recalculate the emergency route.',
              tag: 'ROUTER',
            },
            {
              label: 'Read Briefing',
              text: 'Read the emergency briefing.',
              tag: 'COMM',
            },
            {
              label: 'Resolve Incident',
              text: 'Resolve the incident and release resources.',
              tag: 'RESOLVE',
            },
          ].map((cmd, i) => (
            <button
              key={i}
              onClick={() => {
                setUserTranscript(cmd.text);
                handleVoiceCommandOrIncident(cmd.text);
              }}
              className="px-2 py-1 rounded bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors text-[10px] cursor-pointer flex items-center gap-1.5"
            >
              <Zap className="w-2.5 h-2.5 text-pink-400" />
              <span>{cmd.label}</span>
              <span className="text-[8px] px-1 py-0.2 rounded bg-slate-900 border border-slate-700 text-cyan-300 font-mono">
                {cmd.tag}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Collapsible Developer / Debug Panel */}
      <div className="pt-2 border-t border-slate-800">
        <button
          onClick={() => setIsDebugOpen(!isDebugOpen)}
          className="w-full flex items-center justify-between text-[10px] text-slate-400 hover:text-slate-200 transition-colors cursor-pointer py-1"
        >
          <span className="flex items-center gap-1.5 font-bold">
            <Terminal className="w-3 h-3 text-cyan-400" />
            VOICE & AUDIO SYSTEM DIAGNOSTICS
          </span>
          {isDebugOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {isDebugOpen && (
          <div className="mt-2 p-3 bg-slate-950 rounded-lg border border-slate-800 text-[10px] font-mono grid grid-cols-2 sm:grid-cols-4 gap-2.5 animate-in fade-in">
            <div className="space-y-0.5">
              <span className="text-slate-500 block">Secure Context:</span>
              <span
                className={`font-bold ${
                  typeof window !== 'undefined' && window.isSecureContext
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {typeof window !== 'undefined' && window.isSecureContext ? 'YES (HTTPS/Localhost)' : 'NO'}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 block">Browser Mic Permission:</span>
              <span
                className={`font-bold ${
                  browserPermState === 'GRANTED'
                    ? 'text-emerald-400'
                    : browserPermState === 'DENIED'
                    ? 'text-red-400'
                    : 'text-cyan-400'
                }`}
              >
                {browserPermState}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 block">Microphone Hardware:</span>
              <span className="text-cyan-400 font-bold truncate block">
                {audioDevices.length > 0
                  ? `${audioDevices.length} Device(s) Detected`
                  : 'Searching...'}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 block">Audio Input Stream:</span>
              <span
                className={`font-bold ${
                  voiceStatus === 'LISTENING' ? 'text-emerald-400' : 'text-slate-500'
                }`}
              >
                {voiceStatus === 'LISTENING'
                  ? `RECEIVING (${(audioInLevel * 100).toFixed(1)}% RMS)`
                  : 'STANDBY'}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 block">Gemini Live Engine:</span>
              <span
                className={`font-bold ${
                  geminiLiveState === 'CONNECTED'
                    ? 'text-emerald-400'
                    : geminiLiveState === 'FALLBACK'
                    ? 'text-yellow-400'
                    : 'text-red-400'
                }`}
              >
                {geminiLiveState === 'CONNECTED'
                  ? 'LIVE WS (16kHz PCM)'
                  : geminiLiveState === 'FALLBACK'
                  ? 'HYBRID CLOUD FALLBACK'
                  : 'DISCONNECTED'}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 block">CERA Voice Output:</span>
              <span className="text-pink-400 font-bold">
                {geminiTTSService.getIsSpeaking() ? `PLAYING (${CERA_VOICE_NAME} 24kHz)` : 'IDLE'}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 block">Active Orchestrator Agent:</span>
              <span className="text-white font-bold">{activeAgentName}</span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 block">Last Executed Tool:</span>
              <span className="text-cyan-300 font-bold truncate block">{lastExecutedTool}</span>
            </div>

            {detailedError && (
              <div className="col-span-2 sm:col-span-4 p-2 bg-red-950/60 rounded border border-red-800 space-y-0.5">
                <span className="text-red-400 font-bold block">Last Error Diagnostic:</span>
                <span className="text-red-200 block">
                  [{detailedError.name}] {detailedError.message}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
