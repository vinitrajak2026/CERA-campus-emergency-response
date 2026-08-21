import React, { useState, useEffect } from 'react';
import { useEmergency } from '../context/EmergencyContext';
import { twilioService } from '../services/twilioService';
import {
  EmergencyContact,
  TwilioCommunicationRecord,
  TwilioSystemStatus,
  ActivePhoneCallState,
} from '../types/emergency';
import {
  Phone,
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  PhoneOff,
  Send,
  MessageSquare,
  Radio,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Clock,
  UserCheck,
  Zap,
  Volume2,
  RefreshCw,
  Sparkles,
  Layers,
  Flame,
  Activity,
  Sliders,
} from 'lucide-react';

export const TwilioCommunicationCenter: React.FC = () => {
  const { incidents, selectedIncident, addAuditLog, briefing } = useEmergency();

  const [status, setStatus] = useState<TwilioSystemStatus>({
    configured: false,
    demoMode: true,
    phoneNumber: '+1 (555) 019-CERA [DEMO]',
    accountSidMasked: 'AC••••••••••••••••••••••••••••••••',
    callsCount: { active: 0, completed: 0, failed: 0 },
    smsCount: { sent: 0, failed: 0 },
  });

  const [contacts, setContacts] = useState<EmergencyContact[]>(twilioService.getContacts());
  const [history, setHistory] = useState<TwilioCommunicationRecord[]>(twilioService.getHistory());
  const [activeCall, setActiveCall] = useState<ActivePhoneCallState | null>(twilioService.getActiveCall());

  // Outbound custom message state
  const [customTo, setCustomTo] = useState('+919848012345');
  const [customName, setCustomName] = useState('Campus Security Chief');
  const [customMessage, setCustomMessage] = useState(
    'CERA EMERGENCY BROADCAST: Critical incident active at Vignan U-Block. Emergency responders deployed. Follow designated safe routes.'
  );
  const [isCalling, setIsCalling] = useState(false);
  const [isSendingSMS, setIsSendingSMS] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<string>('contact-sec');

  // Load status and listen to changes
  const refreshData = async () => {
    const s = await twilioService.checkStatus();
    setStatus(s);
    setContacts(twilioService.getContacts());
    setHistory(twilioService.getHistory());
    setActiveCall(twilioService.getActiveCall());
  };

  useEffect(() => {
    refreshData();
    const unsubscribe = twilioService.subscribe(() => {
      setContacts(twilioService.getContacts());
      setHistory(twilioService.getHistory());
      setActiveCall(twilioService.getActiveCall());
    });
    return unsubscribe;
  }, []);

  // Preset incident templates
  const applyTemplate = (type: 'FIRE' | 'MEDICAL' | 'EVACUATION' | 'REPLAN') => {
    const loc = selectedIncident?.location || 'Vignan U-Block';
    if (type === 'FIRE') {
      setCustomMessage(
        `🚨 CERA CODE RED: Fire emergency confirmed at ${loc}. Security perimeter established. Evacuate via NTR Library corridor immediately.`
      );
    } else if (type === 'MEDICAL') {
      setCustomMessage(
        `🚑 CERA MED-COMMAND: Casualty triage in progress at ${loc}. Trauma bay at Vignan Health Center on standby. Clear transit lanes.`
      );
    } else if (type === 'EVACUATION') {
      setCustomMessage(
        `📢 CERA EVACUATION NOTICE: Orderly evacuation ordered for ${loc}. Proceed calmly to Lara Playground assembly zone. DO NOT use elevators.`
      );
    } else if (type === 'REPLAN') {
      setCustomMessage(
        `⚠ CERA ROUTE UPDATE: Main corridor blocked. Alternative safe corridor active: ${loc} → NTR Library → Health Center.`
      );
    }
  };

  const handleSelectContact = (contact: EmergencyContact) => {
    setSelectedContactId(contact.id);
    setCustomTo(contact.phoneNumber);
    setCustomName(contact.name);
  };

  const handleMakeCall = async (targetTo = customTo, targetName = customName, text = customMessage) => {
    setIsCalling(true);
    addAuditLog('AGENT', 'Twilio Gateway', 'OUTBOUND_CALL_REQUESTED', `Dialing ${targetName} (${targetTo})`);
    await twilioService.makeEmergencyCall(targetTo, targetName, text, selectedIncident?.id);
    setIsCalling(false);
    await refreshData();
  };

  const handleSendSMS = async (targetTo = customTo, targetName = customName, text = customMessage) => {
    setIsSendingSMS(true);
    addAuditLog('AGENT', 'Twilio Gateway', 'OUTBOUND_SMS_DISPATCHED', `SMS to ${targetName} (${targetTo})`);
    await twilioService.sendEmergencySMS(targetTo, targetName, text, selectedIncident?.id);
    setIsSendingSMS(false);
    await refreshData();
  };

  const handleBroadcastAll = async () => {
    setIsSendingSMS(true);
    addAuditLog('AGENT', 'Communication Agent', 'MASS_SMS_BROADCAST', `Transmitting broadcast to all ${contacts.length} verified contacts.`);
    await twilioService.broadcastEmergencyAlert(customMessage, selectedIncident?.id);
    setIsSendingSMS(false);
    await refreshData();
  };

  const handleSimulateInboundCall = () => {
    addAuditLog('INCIDENT', 'Twilio Inbound', 'INCOMING_EMERGENCY_CALL', 'Student incoming call from +919848012345');
    twilioService.simulateIncomingCall('+919848012345', 'FIRE_UBLOCK');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-4 font-mono text-xs space-y-4">
      {/* Top Banner: Twilio Telephony Operational Status */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 shadow-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-800 pb-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-red-600/20 border border-red-500/40 text-red-400">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-wider">
                  TWILIO EMERGENCY TELEPHONY & BROADCAST CORE
                </h2>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                    status.configured
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                      : 'bg-amber-950 text-amber-300 border-amber-700'
                  }`}
                >
                  {status.configured ? '✓ LIVE TWILIO GATEWAY' : '⚡ HACKATHON DEMO SIMULATION'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Official Twilio Voice & SMS integration layer with G.711 μ-law bidirectional audio streaming
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSimulateInboundCall}
              className="py-1.5 px-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-red-900/40"
            >
              <PhoneIncoming className="w-3.5 h-3.5 animate-bounce" />
              <span>Simulate Incoming Student Call</span>
            </button>

            <button
              onClick={refreshData}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 cursor-pointer"
              title="Refresh status"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Telephony Status Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
          <div className="bg-slate-950/70 border border-slate-800 rounded p-2.5">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Twilio DID Number</span>
            <span className="text-white font-bold text-xs">{status.phoneNumber}</span>
            <span className="text-[9px] text-emerald-400 block mt-0.5">Voice & SMS Enabled</span>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded p-2.5">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Account SID</span>
            <span className="text-slate-300 font-mono text-[10px]">{status.accountSidMasked}</span>
            <span className="text-[9px] text-cyan-400 block mt-0.5">Server-Side Authenticated</span>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded p-2.5">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Voice Calls Dispatched</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-white font-bold text-sm">{status.callsCount.completed}</span>
              <span className="text-[9px] text-slate-400">({status.callsCount.failed} failed)</span>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded p-2.5">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Emergency SMS Sent</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-white font-bold text-sm">{status.smsCount.sent}</span>
              <span className="text-[9px] text-slate-400">({status.smsCount.failed} failed)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Active Inbound/Outbound Phone Call Floating Card */}
      {activeCall && (
        <div className="bg-slate-900 border-2 border-red-500 rounded-lg p-4 shadow-[0_0_25px_rgba(239,68,68,0.35)] animate-in fade-in slide-in-from-top-4">
          <div className="flex items-center justify-between border-b border-red-500/40 pb-2.5 mb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-red-600 text-white animate-pulse">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">
                    ACTIVE PHONE CALL — {activeCall.caller}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-red-950 border border-red-700 text-red-300 font-bold">
                    {activeCall.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Twilio Media Stream: 8kHz μ-law ↔ Gemini Live 16kHz PCM
                </p>
              </div>
            </div>

            <button
              onClick={() => twilioService.endActiveCall()}
              className="py-1.5 px-3 bg-red-800 hover:bg-red-700 text-white rounded font-bold flex items-center gap-1.5 cursor-pointer text-xs"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>End Call</span>
            </button>
          </div>

          {/* Transcript Log */}
          <div className="bg-slate-950 rounded border border-slate-800 p-3 space-y-2 max-h-48 overflow-y-auto">
            {activeCall.transcripts.length === 0 ? (
              <div className="text-slate-400 italic text-center py-2">
                Establishing bidirectional audio stream...
              </div>
            ) : (
              activeCall.transcripts.map((t, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    t.speaker === 'CERA' ? 'items-start' : 'items-end'
                  }`}
                >
                  <div
                    className={`max-w-[85%] p-2 rounded text-xs ${
                      t.speaker === 'CERA'
                        ? 'bg-pink-950/60 border border-pink-700 text-pink-200'
                        : 'bg-cyan-950/60 border border-cyan-700 text-cyan-200'
                    }`}
                  >
                    <span className="text-[9px] font-bold block opacity-75 mb-0.5">
                      {t.speaker === 'CERA' ? '🌸 CERA Voice Core' : `📞 Caller (${activeCall.caller})`} • {t.timestamp}
                    </span>
                    {t.text}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Main Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        {/* Left Column: Outbound Dispatch Station & Presets (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Dispatch Control Station */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3 shadow">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">
                  Outbound Telephony & SMS Dispatch
                </h3>
              </div>
              <span className="text-[10px] text-slate-400">Incident: {selectedIncident?.id || 'INC-1'}</span>
            </div>

            {/* Quick Emergency Templates */}
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1.5">
                Rapid Emergency Script Templates
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  onClick={() => applyTemplate('FIRE')}
                  className="py-1.5 px-2 bg-slate-950 hover:bg-red-950 border border-slate-800 hover:border-red-600 rounded text-slate-300 hover:text-red-300 font-bold transition-all cursor-pointer text-left"
                >
                  🔥 Code Red Fire
                </button>
                <button
                  onClick={() => applyTemplate('MEDICAL')}
                  className="py-1.5 px-2 bg-slate-950 hover:bg-emerald-950 border border-slate-800 hover:border-emerald-600 rounded text-slate-300 hover:text-emerald-300 font-bold transition-all cursor-pointer text-left"
                >
                  🚑 Trauma Medical
                </button>
                <button
                  onClick={() => applyTemplate('EVACUATION')}
                  className="py-1.5 px-2 bg-slate-950 hover:bg-amber-950 border border-slate-800 hover:border-amber-600 rounded text-slate-300 hover:text-amber-300 font-bold transition-all cursor-pointer text-left"
                >
                  📢 Campus Evac
                </button>
                <button
                  onClick={() => applyTemplate('REPLAN')}
                  className="py-1.5 px-2 bg-slate-950 hover:bg-cyan-950 border border-slate-800 hover:border-cyan-600 rounded text-slate-300 hover:text-cyan-300 font-bold transition-all cursor-pointer text-left"
                >
                  ⚠ Re-route Notice
                </button>
              </div>
            </div>

            {/* Recipient Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                  Recipient Name
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white focus:outline-none focus:border-cyan-500 font-mono text-xs"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                  Phone Number (E.164)
                </label>
                <input
                  type="text"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white focus:outline-none focus:border-cyan-500 font-mono text-xs"
                />
              </div>
            </div>

            {/* Message Body */}
            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                Emergency Voice & SMS Payload (TwiML / Text)
              </label>
              <textarea
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white focus:outline-none focus:border-cyan-500 font-mono text-xs"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={() => handleMakeCall()}
                disabled={isCalling}
                className="flex-1 py-2 px-3 bg-red-600 hover:bg-red-500 disabled:bg-slate-800 text-white font-bold rounded flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs shadow-md shadow-red-900/30"
              >
                <Phone className={`w-3.5 h-3.5 ${isCalling ? 'animate-spin' : ''}`} />
                <span>{isCalling ? 'DIALING...' : 'Dispatch Twilio Voice Call'}</span>
              </button>

              <button
                onClick={() => handleSendSMS()}
                disabled={isSendingSMS}
                className="flex-1 py-2 px-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 text-white font-bold rounded flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs shadow-md shadow-cyan-900/30"
              >
                <Send className={`w-3.5 h-3.5 ${isSendingSMS ? 'animate-spin' : ''}`} />
                <span>{isSendingSMS ? 'SENDING...' : 'Send Emergency SMS'}</span>
              </button>

              <button
                onClick={handleBroadcastAll}
                disabled={isSendingSMS}
                className="py-2 px-3.5 bg-purple-700 hover:bg-purple-600 text-white font-bold rounded flex items-center gap-1.5 transition-colors cursor-pointer text-xs"
                title="Broadcast SMS to All Emergency Contacts"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Broadcast to All ({contacts.length})</span>
              </button>
            </div>
          </div>

          {/* Verified Emergency Contact Directory */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">
                  Verified Emergency Contact Registry
                </h3>
              </div>
              <span className="text-[10px] text-slate-400">{contacts.length} registered</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  onClick={() => handleSelectContact(contact)}
                  className={`p-2.5 rounded border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 ${
                    selectedContactId === contact.id
                      ? 'bg-slate-950 border-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{contact.name}</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-cyan-400 border border-slate-700">
                        {contact.role}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{contact.department}</span>
                      <span>•</span>
                      <span className="font-mono text-slate-300">{contact.phoneNumber}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMakeCall(contact.phoneNumber, contact.name);
                      }}
                      className="py-1 px-2.5 bg-red-600/30 hover:bg-red-600 border border-red-500/60 hover:border-red-500 text-red-300 hover:text-white rounded font-bold flex items-center gap-1 text-[10px] cursor-pointer"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSendSMS(contact.phoneNumber, contact.name);
                      }}
                      className="py-1 px-2.5 bg-cyan-600/30 hover:bg-cyan-600 border border-cyan-500/60 hover:border-cyan-500 text-cyan-300 hover:text-white rounded font-bold flex items-center gap-1 text-[10px] cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>SMS</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Communication Audit Log & Activity Stream (5 Cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col h-[580px] shadow">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3 shrink-0">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <h3 className="font-bold text-white text-xs uppercase tracking-wider">
                Telephony & SMS Audit Log
              </h3>
            </div>
            <span className="text-[10px] text-slate-400">{history.length} records</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {history.length === 0 ? (
              <div className="text-slate-400 italic text-center py-8">
                No communication dispatched yet. Trigger an emergency action to test.
              </div>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 bg-slate-950 border border-slate-800 rounded text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                          item.type === 'CALL'
                            ? 'bg-red-950 text-red-400 border border-red-800'
                            : 'bg-cyan-950 text-cyan-400 border border-cyan-800'
                        }`}
                      >
                        {item.type}
                      </span>
                      <span className="font-bold text-white">{item.recipientName}</span>
                    </div>
                    <span className="text-[9px] text-slate-400">{item.timestamp}</span>
                  </div>

                  <div className="text-slate-300 text-[10px] bg-slate-900/80 p-1.5 rounded border border-slate-800/80 font-mono">
                    {item.message}
                  </div>

                  <div className="flex items-center justify-between text-[9px] pt-0.5">
                    <span className="text-slate-400 font-mono">
                      {item.sid ? `SID: ${item.sid.slice(0, 16)}...` : item.recipientNumber}
                    </span>
                    <div className="flex items-center gap-1">
                      {item.isSimulated && (
                        <span className="px-1 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-800 text-[8px]">
                          SIMULATED
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.2 rounded font-bold ${
                          item.status === 'DELIVERED' || item.status === 'SENT' || item.status === 'SIMULATED'
                            ? 'text-emerald-400 bg-emerald-950 border border-emerald-800'
                            : item.status === 'EXECUTING'
                            ? 'text-amber-400 bg-amber-950 border border-amber-800'
                            : 'text-red-400 bg-red-950 border border-red-800'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
