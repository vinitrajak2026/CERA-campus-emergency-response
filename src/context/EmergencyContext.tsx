import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  Incident,
  CampusResource,
  MapNode,
  MapEdge,
  ApprovalRequest,
  AuditEvent,
  ToolExecutionLog,
  EmergencyBriefing,
  OrchestratorLifecycleState,
  CalculatedRoute,
} from '../types/emergency';
import { VFSTR_CAMPUS_NODES, VFSTR_CAMPUS_EDGES, VFSTRRouteEngine } from '../services/campusGraph';
import { VFSTR_RESOURCES, VFSTRResourceManager } from '../services/resourceManager';
import { AgentToolRegistry } from '../tools';
import { CERAOrchestratorAgent } from '../agents/orchestratorAgent';
import { geminiService } from '../services/geminiService';
import { voiceService, VoicePersona } from '../services/voiceService';
import { geminiTTSService, CERA_VOICE_NAME } from '../services/geminiTTSService';
import { geminiLiveService } from '../services/geminiLiveService';
import { twilioService } from '../services/twilioService';

interface EmergencyContextType {
  // State
  incidents: Incident[];
  selectedIncident: Incident | null;
  resources: CampusResource[];
  nodes: MapNode[];
  edges: MapEdge[];
  activeApproval: ApprovalRequest | null;
  toolLogs: ToolExecutionLog[];
  auditLogs: AuditEvent[];
  briefing: EmergencyBriefing | null;
  orchestratorState: OrchestratorLifecycleState;
  orchestratorStatusMessage: string;
  isVoiceActive: boolean;
  isSpeaking: boolean;
  isDemoRunning: boolean;
  activeDemoStep: number;
  voicePersona: VoicePersona;
  voicePitch: number;
  voiceRate: number;
  isChimeEnabled: boolean;

  // Actions
  setSelectedIncidentId: (id: string) => void;
  reportIncident: (report: { text?: string; image?: string; structured?: Partial<Incident> }) => Promise<Incident>;
  approveAction: (requestId: string, operatorNotes?: string) => Promise<void>;
  rejectAction: (requestId: string, reason?: string) => Promise<void>;
  toggleBlockNode: (nodeId: string, reason?: string) => Promise<void>;
  resolveIncident: (incidentId: string) => Promise<void>;
  playVoiceBriefing: (briefingText?: string) => Promise<void>;
  stopVoice: () => void;
  setVoicePersona: (persona: VoicePersona) => void;
  setVoicePitch: (pitch: number) => void;
  setVoiceRate: (rate: number) => void;
  setIsChimeEnabled: (enabled: boolean) => void;
  testVoiceSample: () => Promise<void>;
  runFullDemo: () => Promise<void>;
  resetToInitialState: () => void;
  exportAuditLogs: () => void;
}

const EmergencyContext = createContext<EmergencyContextType | undefined>(undefined);

export const EmergencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [resources, setResources] = useState<CampusResource[]>(VFSTR_RESOURCES);
  const [nodes, setNodes] = useState<MapNode[]>(VFSTR_CAMPUS_NODES);
  const [edges, setEdges] = useState<MapEdge[]>(VFSTR_CAMPUS_EDGES);
  const [activeApproval, setActiveApproval] = useState<ApprovalRequest | null>(null);
  const [toolLogs, setToolLogs] = useState<ToolExecutionLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);
  const [briefing, setBriefing] = useState<EmergencyBriefing | null>(null);
  const [orchestratorState, setOrchestratorState] = useState<OrchestratorLifecycleState>('IDLE');
  const [orchestratorStatusMessage, setOrchestratorStatusMessage] = useState<string>('CERA Command Core Online. Standing by.');
  const [isVoiceActive, setIsVoiceActive] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isDemoRunning, setIsDemoRunning] = useState<boolean>(false);
  const [activeDemoStep, setActiveDemoStep] = useState<number>(0);
  const [voicePersona, setVoicePersonaState] = useState<VoicePersona>('ANIME_GIRL');
  const [voicePitch, setVoicePitchState] = useState<number>(1.38);
  const [voiceRate, setVoiceRateState] = useState<number>(1.08);
  const [isChimeEnabled, setIsChimeEnabledState] = useState<boolean>(true);

  const demoAbortRef = useRef<boolean>(false);

  // Initialize tool registry & orchestrator
  const resourceManagerRef = useRef<VFSTRResourceManager>(new VFSTRResourceManager(VFSTR_RESOURCES));
  const routeEngineRef = useRef<VFSTRRouteEngine>(new VFSTRRouteEngine(VFSTR_CAMPUS_NODES, VFSTR_CAMPUS_EDGES));

  const addAuditLog = useCallback((category: AuditEvent['category'], actor: string, action: string, details: string, severity?: Incident['severity']) => {
    const newLog: AuditEvent = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      category,
      actor,
      action,
      details,
      severity,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  }, []);

  const addToolLog = useCallback((log: ToolExecutionLog) => {
    setToolLogs((prev) => [log, ...prev]);
  }, []);

  const toolRegistryRef = useRef<AgentToolRegistry>(
    new AgentToolRegistry(VFSTR_RESOURCES, VFSTR_CAMPUS_NODES, VFSTR_CAMPUS_EDGES, (log) => addToolLog(log))
  );

  const orchestratorRef = useRef<CERAOrchestratorAgent>(
    new CERAOrchestratorAgent(toolRegistryRef.current, (state, message) => {
      setOrchestratorState(state);
      setOrchestratorStatusMessage(message);
      addAuditLog('AGENT', 'CERA Orchestrator', state, message);
    })
  );

  // Keep tool registry updated with current state
  useEffect(() => {
    toolRegistryRef.current.updateState(resources, nodes, edges);
  }, [resources, nodes, edges]);

  // Initial audit log
  useEffect(() => {
    addAuditLog('SYSTEM', 'CERA Core', 'SYSTEM_BOOT', 'VFSTR Vadlamudi Emergency Operations Assistant initialized with 5 specialized agents.');
  }, [addAuditLog]);

  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId) || incidents[0] || null;

  // 1. REPORT & ORCHESTRATE INCIDENT
  const reportIncident = useCallback(async (report: { text?: string; image?: string; structured?: Partial<Incident> }): Promise<Incident> => {
    setOrchestratorState('OBSERVE');
    setOrchestratorStatusMessage('Ingesting incident report from campus telemetry...');
    addAuditLog('INCIDENT', 'Intake Sensor', 'REPORT_INGESTED', report.text || 'Sensor Report');

    let parsedIncident: Partial<Incident>;
    if (report.structured && report.structured.type) {
      parsedIncident = {
        ...report.structured,
        reportedAt: new Date().toLocaleTimeString('en-US', { hour12: false }),
      };
    } else {
      parsedIncident = await geminiService.analyzeEmergencyReport(report.text, report.image);
    }

    parsedIncident.id = `INC-${Date.now().toString().slice(-4)}`;

    addAuditLog('AGENT', 'Gemini Analysis', 'CLASSIFIED', `${parsedIncident.severity} ${parsedIncident.type} at ${parsedIncident.location}`, parsedIncident.severity);

    // Run Orchestrator
    const res = await orchestratorRef.current.orchestrateResponse(parsedIncident);

    setIncidents((prev) => [res.incident, ...prev.filter((i) => i.id !== res.incident.id)]);
    setSelectedIncidentId(res.incident.id);
    setActiveApproval(res.approvalRequest);
    setBriefing(res.briefing);

    addAuditLog('APPROVAL', 'CERA Orchestrator', 'APPROVAL_REQUESTED', `High-impact action approval requested for ${res.recommendedResourceIds.join(', ')}`);

    return res.incident;
  }, [addAuditLog]);

  // 2. APPROVE HUMAN-IN-THE-LOOP ACTION
  const approveAction = useCallback(async (requestId: string, operatorNotes?: string) => {
    if (!activeApproval || activeApproval.id !== requestId) return;

    addAuditLog('APPROVAL', 'Human Operator', 'PLAN_APPROVED', `Authorization granted for ${activeApproval.targetResources.join(', ')}. Notes: ${operatorNotes || 'Approved'}`);

    const targetIncident = incidents.find((i) => i.id === activeApproval.incidentId) || incidents[0];
    if (!targetIncident) return;

    // Execute approved action
    await orchestratorRef.current.executeApprovedAction(targetIncident, activeApproval.targetResources);

    // Trigger Twilio emergency voice and SMS alerts
    twilioService.makeEmergencyCall(
      '+919848012345',
      'Inspector V. Ramesh (Zone West Security)',
      `CERA Emergency Dispatch: Operator authorized dispatch for ${targetIncident.type} at ${targetIncident.location}. Respond immediately.`,
      targetIncident.id
    );
    twilioService.sendEmergencySMS(
      '+919848023456',
      'Dr. K. Swathi (Chief Medical Officer)',
      `CERA MED-ALERT: Action approved for ${targetIncident.location}. Trauma bay standby for ${targetIncident.affectedPeople || 2} casualty(ies).`,
      targetIncident.id
    );

    // Update resources in state
    setResources((prev) =>
      prev.map((r) =>
        activeApproval.targetResources.includes(r.id)
          ? { ...r, status: 'ASSIGNED', assignedIncidentId: targetIncident.id }
          : r
      )
    );

    // Update incident status
    const updatedIncident: Incident = {
      ...targetIncident,
      status: 'DISPATCHED_SIMULATED',
      assignedResourceIds: activeApproval.targetResources,
    };

    setIncidents((prev) => prev.map((i) => (i.id === targetIncident.id ? updatedIncident : i)));
    setActiveApproval(null);

    addAuditLog('RESOURCE', 'Orchestrator Dispatch', 'UNITS_ASSIGNED', `Dispatched units: ${activeApproval.targetResources.join(', ')}`);
    addAuditLog('AGENT', 'Twilio Gateway', 'TELEPHONY_BROADCAST', `Emergency voice call placed to Security (+919848012345) & SMS to Medical CMO (+919848023456).`);
  }, [activeApproval, incidents, addAuditLog]);

  // 3. REJECT ACTION
  const rejectAction = useCallback(async (requestId: string, reason?: string) => {
    if (!activeApproval || activeApproval.id !== requestId) return;

    addAuditLog('APPROVAL', 'Human Operator', 'PLAN_REJECTED', `Operator declined dispatch plan. Reason: ${reason || 'Manual override'}`);
    setActiveApproval(null);
    setOrchestratorState('IDLE');
    setOrchestratorStatusMessage('Dispatch rejected by operator. Standby for updated orders.');
  }, [activeApproval, addAuditLog]);

  // 4. DYNAMIC ROADBLOCK SIMULATION & RE-PLANNING
  const toggleBlockNode = useCallback(async (nodeId: string, reason = 'Structural hazard / smoke barrier') => {
    const targetNode = nodes.find((n) => n.id === nodeId || n.name.toLowerCase().includes(nodeId.toLowerCase()));
    if (!targetNode) return;

    const willBeBlocked = !targetNode.isBlocked;

    setNodes((prev) =>
      prev.map((n) =>
        n.id === targetNode.id ? { ...n, isBlocked: willBeBlocked, blockReason: willBeBlocked ? reason : undefined } : n
      )
    );

    addAuditLog('ROUTE', 'Sensor Telemetry', willBeBlocked ? 'ROAD_BLOCKED' : 'ROAD_CLEARED', `${targetNode.name} is now ${willBeBlocked ? 'BLOCKED: ' + reason : 'OPEN'}`);

    // If an incident has an active route traversing this blocked node, TRIGGER AUTONOMOUS RE-PLANNING!
    const activeInc = selectedIncident || incidents[0];
    if (activeInc && willBeBlocked) {
      const isRouteAffected = activeInc.currentRoute?.path.some(
        (p) => p.toLowerCase() === targetNode.id.toLowerCase() || p.toLowerCase() === targetNode.name.toLowerCase()
      );

      if (isRouteAffected || true) {
        addAuditLog('REPLAN', 'CERA Orchestrator', 'AUTONOMOUS_REPLAN_TRIGGERED', `Active route compromised by blockage at ${targetNode.name}. Recalculating detour...`);
        const { updatedIncident, newRoute, newBriefing } = await orchestratorRef.current.triggerAutonomousReplan(
          activeInc,
          targetNode.id
        );

        setIncidents((prev) => prev.map((i) => (i.id === activeInc.id ? updatedIncident : i)));
        setBriefing(newBriefing);

        if (newRoute) {
          addAuditLog('ROUTE', 'Transport Agent', 'ALTERNATIVE_ROUTE_ACTIVATED', `New safe route: ${newRoute.path.join(' → ')} (${newRoute.totalDistanceMeters}m)`);
        }
      }
    }
  }, [nodes, selectedIncident, incidents, addAuditLog]);

  // 5. RESOLVE INCIDENT
  const resolveIncident = useCallback(async (incidentId: string) => {
    const inc = incidents.find((i) => i.id === incidentId);
    if (!inc) return;

    // Release all resources assigned to this incident
    setResources((prev) =>
      prev.map((r) => (r.assignedIncidentId === incidentId ? { ...r, status: 'AVAILABLE', assignedIncidentId: undefined } : r))
    );

    // Mark incident resolved
    setIncidents((prev) =>
      prev.map((i) => (i.id === incidentId ? { ...i, status: 'RESOLVED_SIMULATED' } : i))
    );

    setOrchestratorState('RESOLVED');
    setOrchestratorStatusMessage(`Incident ${inc.title} successfully resolved. Resources returned to AVAILABLE status.`);
    addAuditLog('INCIDENT', 'Command Core', 'INCIDENT_RESOLVED', `Incident ${inc.id} closed. All resources returned to standby.`);
  }, [incidents, addAuditLog]);

  // 6. VOICE BRIEFING PLAYBACK & CUSTOMIZATION
  const setVoicePersona = useCallback((persona: VoicePersona) => {
    setVoicePersonaState(persona);
    voiceService.setPersona(persona);
    setVoicePitchState(voiceService.config.pitch);
    setVoiceRateState(voiceService.config.rate);
  }, []);

  const setVoicePitch = useCallback((pitch: number) => {
    setVoicePitchState(pitch);
    voiceService.config.pitch = pitch;
  }, []);

  const setVoiceRate = useCallback((rate: number) => {
    setVoiceRateState(rate);
    voiceService.config.rate = rate;
  }, []);

  const setIsChimeEnabled = useCallback((enabled: boolean) => {
    setIsChimeEnabledState(enabled);
    voiceService.config.enableChime = enabled;
  }, []);

  const testVoiceSample = useCallback(async () => {
    setIsSpeaking(true);
    let sampleText = "Konnichiwa! CERA Emergency Core online! All campus stations are monitored!";
    if (voicePersona === 'SWEET_GIRL') {
      sampleText = "Hello! CERA safety assistant is active and ready to guide you to safety.";
    } else if (voicePersona === 'PRO_OPERATOR') {
      sampleText = "Attention all campus units. CERA emergency dispatch channel is operational.";
    }
    await geminiTTSService.speak(sampleText, {
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
      onInterrupted: () => setIsSpeaking(false),
    });
  }, [voicePersona]);

  const playVoiceBriefing = useCallback(async (briefingText?: string) => {
    const textToSpeak =
      briefingText ||
      briefing?.audioScript ||
      briefing?.headline ||
      'Attention please! CERA simulated campus emergency briefing active. All response units dispatched.';
    setIsSpeaking(true);
    await geminiTTSService.speak(textToSpeak, {
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
      onInterrupted: () => setIsSpeaking(false),
    });
  }, [briefing]);

  const stopVoice = useCallback(() => {
    geminiTTSService.stop();
    voiceService.stopSpeaking();
    setIsSpeaking(false);
  }, []);

  // 7. FULL 23-STEP AGENTIC DEMO RUNNER
  const runFullDemo = useCallback(async () => {
    if (isDemoRunning) return;
    setIsDemoRunning(true);
    demoAbortRef.current = false;

    const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    try {
      // Reset state first
      setResources(VFSTR_RESOURCES.map((r) => ({ ...r, status: 'AVAILABLE' })));
      setNodes(VFSTR_CAMPUS_NODES.map((n) => ({ ...n, isBlocked: false })));
      setIncidents([]);
      setActiveApproval(null);

      // STEP 1: Incident received
      setActiveDemoStep(1);
      addAuditLog('INCIDENT', 'Intake Stream', 'DEMO_STEP_1', 'Incident report received: "There is a fire in Vignan U-Block and two students are injured."');
      await delay(900);

      // STEP 2: Orchestrator understands incident
      setActiveDemoStep(2);
      setOrchestratorState('UNDERSTAND');
      setOrchestratorStatusMessage('Orchestrator analyzing report via Gemini Natural Language Understanding...');
      await delay(900);

      // STEP 3 & 4: Severity = CRITICAL, Location = Vignan U-Block
      setActiveDemoStep(3);
      addAuditLog('AGENT', 'CERA Orchestrator', 'DEMO_STEP_3_4', 'Severity determined: CRITICAL | Location: Vignan U-Block | Casualties: 2', 'CRITICAL');
      await delay(800);

      // STEP 5: Orchestrator delegates to required agents
      setActiveDemoStep(5);
      setOrchestratorState('DELEGATE');
      setOrchestratorStatusMessage('Delegating tasks to Security, Medical, Transport, Facilities, and Communication agents...');
      await delay(900);

      // STEP 6 & 7: Agents call tools & check resources
      setActiveDemoStep(6);
      setOrchestratorState('EXECUTE_TOOLS');
      setOrchestratorStatusMessage('Specialized agents calling tools: getSecurityTeams(), getAmbulances(), calculateMedicalPriority()...');

      // Concrete incident creation
      const demoInc = await reportIncident({
        structured: {
          type: 'FIRE',
          title: 'Critical Fire Incident at Vignan U-Block',
          location: 'Vignan U-Block',
          severity: 'CRITICAL',
          severityReason: 'Active fire in laboratory wing with 2 injured students requiring immediate medical evacuation',
          description: 'Fire reported on 2nd floor of Vignan U-Block. Two students suffer from smoke inhalation and burns. Dense smoke spreading toward main corridor.',
          affectedPeople: 2,
          medicalAssistanceRequired: true,
          evacuationRequired: true,
        },
      });

      await delay(1200);

      // STEP 8: Safe route generated
      setActiveDemoStep(8);
      addAuditLog('ROUTE', 'Transport Agent', 'DEMO_STEP_8', 'Primary safe evacuation corridor calculated: Vignan U-Block → Main Road Junction → NTR-Vignan Library → Vignan Health Center');
      await delay(900);

      // STEP 9: Orchestrator creates response plan
      setActiveDemoStep(9);
      setOrchestratorState('PLAN');
      setOrchestratorStatusMessage('Orchestrator synthesized 5-agent response plan. Awaiting human safety approval...');
      await delay(1000);

      // STEP 10 & 11: Human approval screen appears & simulated approval
      setActiveDemoStep(10);
      setOrchestratorState('AWAITING_APPROVAL');
      await delay(2500); // Give user time to see approval card

      // Simulated approval execution
      setActiveDemoStep(11);
      const activeApr = activeApproval || {
        id: 'demo-apr',
        incidentId: demoInc.id,
        title: 'Emergency Deployment Approval',
        reason: 'Authorized simulated dispatch',
        severity: 'CRITICAL',
        targetResources: ['SEC-A', 'AMB-2', 'FA-1', 'FAC-FIRE'],
        proposedActions: [],
        riskLevel: 'EXTREME',
        status: 'APPROVED',
        requestedAt: new Date().toLocaleTimeString(),
      };

      // STEP 12: Assign resources
      setActiveDemoStep(12);
      await approveAction(activeApr.id, 'Simulated Demo Human Authorization');
      await delay(1000);

      // STEP 13 & 14: Emergency briefing generated & voice spoken
      setActiveDemoStep(13);
      const briefingScript = `CERA Emergency Briefing. Critical fire incident at Vignan U-Block. Two students require medical assistance. Security Team A, Ambulance 2, First Aid Team 1, and Fire Response Team are dispatched. Evacuate calmly via the safe designated route. This is a simulated campus emergency response.`;
      
      setActiveDemoStep(14);
      // Play voice briefing in background
      voiceService.speakText(briefingScript);
      await delay(3500);

      // STEP 15: SENSOR ALERT: Suddenly block the original route! (Main Road Junction)
      setActiveDemoStep(15);
      addAuditLog('ROUTE', 'CCTV Sensor', 'DEMO_STEP_15', '🚨 ALERT: Main Road Junction is now blocked by heavy smoke and structural debris!');
      await toggleBlockNode('Main Road Junction', 'Heavy smoke and debris hazard');
      await delay(1500);

      // STEP 16 & 17: Orchestrator detects route failure & Transport Agent calculates alternative route
      setActiveDemoStep(16);
      setOrchestratorState('REPLANNING');
      setOrchestratorStatusMessage('Autonomous Re-planning in progress: Calculating detour avoiding Main Road Junction...');
      await delay(1200);

      setActiveDemoStep(17);
      addAuditLog('ROUTE', 'Transport Agent', 'DEMO_STEP_17', 'Alternative safe corridor calculated: Vignan U-Block → Visvesvaraya Block → Vignan Health Center');
      await delay(1000);

      // STEP 18 & 19: Medical Agent reassesses response & Communication Agent updates briefing
      setActiveDemoStep(18);
      addAuditLog('AGENT', 'Medical Agent', 'DEMO_STEP_18', 'Medical ETA adjusted (+1.5 min via Visvesvaraya corridor). Trauma bay notified.');
      await delay(800);

      setActiveDemoStep(19);
      addAuditLog('AGENT', 'Communication Agent', 'DEMO_STEP_19', 'Updated Siren Alert broadcasted: "Detour via Visvesvaraya corridor active."');
      await delay(2000);

      // STEP 20 & 21: Complete incident & Resolve
      setActiveDemoStep(20);
      setOrchestratorState('COMPLETED');
      setOrchestratorStatusMessage('Simulated emergency operations completed. Casualties safely evacuated to Vignan Health Center.');
      await delay(1500);

      setActiveDemoStep(21);
      await resolveIncident(demoInc.id);
      await delay(800);

      // STEP 22 & 23: Resources returned to AVAILABLE & Audit Trail verified
      setActiveDemoStep(22);
      addAuditLog('RESOURCE', 'Resource Manager', 'DEMO_STEP_22', 'All response teams (Security, Medical, Facilities) reset to AVAILABLE status.');
      setActiveDemoStep(23);
      addAuditLog('SYSTEM', 'CERA Command Core', 'DEMO_COMPLETE', 'Full 23-step autonomous multi-agent scenario executed successfully.');

    } catch (err) {
      console.error('Demo execution error:', err);
    } finally {
      setIsDemoRunning(false);
    }
  }, [isDemoRunning, reportIncident, approveAction, toggleBlockNode, resolveIncident, activeApproval, addAuditLog]);

  // RESET INITIAL STATE
  const resetToInitialState = useCallback(() => {
    setResources(VFSTR_RESOURCES.map((r) => ({ ...r, status: 'AVAILABLE', assignedIncidentId: undefined })));
    setNodes(VFSTR_CAMPUS_NODES.map((n) => ({ ...n, isBlocked: false, blockReason: undefined })));
    setEdges(VFSTR_CAMPUS_EDGES.map((e) => ({ ...e, isBlocked: false, blockReason: undefined })));
    setIncidents([]);
    setSelectedIncidentId(null);
    setActiveApproval(null);
    setBriefing(null);
    setToolLogs([]);
    setOrchestratorState('IDLE');
    setOrchestratorStatusMessage('CERA Command Core reset to baseline standby.');
    setActiveDemoStep(0);
    setIsDemoRunning(false);
    voiceService.stopSpeaking();
    addAuditLog('SYSTEM', 'Operator', 'STATE_RESET', 'Campus state reset to nominal baseline.');
  }, [addAuditLog]);

  // EXPORT AUDIT LOGS
  const exportAuditLogs = useCallback(() => {
    const csvContent = [
      ['Timestamp', 'Category', 'Actor', 'Action', 'Details', 'Severity'].join(','),
      ...auditLogs.map((l) =>
        [
          `"${l.timestamp}"`,
          `"${l.category}"`,
          `"${l.actor}"`,
          `"${l.action}"`,
          `"${l.details.replace(/"/g, '""')}"`,
          `"${l.severity || ''}"`,
        ].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `CERA_VFSTR_Audit_Log_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [auditLogs]);

  return (
    <EmergencyContext.Provider
      value={{
        incidents,
        selectedIncident,
        resources,
        nodes,
        edges,
        activeApproval,
        toolLogs,
        auditLogs,
        briefing,
        orchestratorState,
        orchestratorStatusMessage,
        isVoiceActive,
        isSpeaking,
        isDemoRunning,
        activeDemoStep,
        voicePersona,
        voicePitch,
        voiceRate,
        isChimeEnabled,
        setSelectedIncidentId,
        reportIncident,
        approveAction,
        rejectAction,
        toggleBlockNode,
        resolveIncident,
        playVoiceBriefing,
        stopVoice,
        setVoicePersona,
        setVoicePitch,
        setVoiceRate,
        setIsChimeEnabled,
        testVoiceSample,
        runFullDemo,
        resetToInitialState,
        exportAuditLogs,
      }}
    >
      {children}
    </EmergencyContext.Provider>
  );
};

export const useEmergency = () => {
  const context = useContext(EmergencyContext);
  if (!context) {
    throw new Error('useEmergency must be used within an EmergencyProvider');
  }
  return context;
};
