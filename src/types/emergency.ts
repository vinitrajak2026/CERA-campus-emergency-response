export type IncidentType =
  | 'FIRE'
  | 'MEDICAL'
  | 'SECURITY'
  | 'WEATHER'
  | 'ACCIDENT'
  | 'CROWD'
  | 'OTHER';

export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type IncidentStatus =
  | 'NEW'
  | 'ANALYZING'
  | 'ASSESSED'
  | 'ACTION_RECOMMENDED'
  | 'AWAITING_APPROVAL'
  | 'APPROVED'
  | 'DISPATCHED_SIMULATED'
  | 'REPLANNING'
  | 'RESOLVED_SIMULATED'
  | 'CLOSED';

export type ResourceType =
  | 'SECURITY'
  | 'MEDICAL'
  | 'TRANSPORT'
  | 'FACILITIES'
  | 'SHELTER';

export type ResourceStatus =
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'BUSY'
  | 'UNAVAILABLE';

export type AgentRole =
  | 'ORCHESTRATOR'
  | 'SECURITY'
  | 'MEDICAL'
  | 'TRANSPORT'
  | 'FACILITIES'
  | 'COMMUNICATION';

export type OrchestratorLifecycleState =
  | 'IDLE'
  | 'OBSERVE'
  | 'UNDERSTAND'
  | 'PLAN'
  | 'DELEGATE'
  | 'EXECUTE_TOOLS'
  | 'COLLECT_RESULTS'
  | 'DECIDE'
  | 'REQUEST_APPROVAL'
  | 'AWAITING_APPROVAL'
  | 'EXECUTE_APPROVED'
  | 'OBSERVE_NEW_STATE'
  | 'CHECK_PLAN'
  | 'REPLANNING'
  | 'COMPLETED'
  | 'RESOLVED';

export interface CampusResource {
  id: string;
  name: string;
  type: ResourceType;
  location: string;
  status: ResourceStatus;
  capabilities: string[];
  assignedIncidentId?: string;
  etaMinutes?: number;
  contactChannel: string;
  capacity?: number;
  currentLoad?: number;
  coordinates: { x: number; y: number };
}

export interface MapNode {
  id: string;
  name: string;
  type: 'GATE' | 'ACADEMIC' | 'FACILITY' | 'MEDICAL' | 'HOSTEL' | 'SHELTER' | 'PARKING' | 'JUNCTION' | 'HAZARD';
  coordinates: { x: number; y: number };
  isBlocked: boolean;
  blockReason?: string;
  description: string;
  zone?: string;
}

export interface MapEdge {
  from: string;
  to: string;
  distanceMeters: number;
  isBlocked: boolean;
  blockReason?: string;
}

export interface CalculatedRoute {
  path: string[];
  totalDistanceMeters: number;
  estimatedMinutes: number;
  isClear: boolean;
  avoidedNodes: string[];
  waypoints: { id: string; name: string; x: number; y: number }[];
}

export interface ToolExecutionLog {
  id: string;
  timestamp: string;
  agentRole: AgentRole;
  toolName: string;
  parameters: Record<string, any>;
  result: any;
  durationMs: number;
  status: 'SUCCESS' | 'CONFLICT' | 'FAILURE';
  reasoningNote?: string;
}

export interface AgentAssessment {
  agentType: AgentRole;
  agentName: string;
  status: 'IDLE' | 'ANALYZING' | 'ACTION_REQUIRED' | 'DEPLOYED' | 'STANDBY';
  confidenceScore: number;
  findings: string[];
  recommendedResourceIds: string[];
  recommendedActions: string[];
  timestamp: string;
  toolsExecuted: string[];
  details?: Record<string, any>;
}

export interface ApprovalRequest {
  id: string;
  incidentId: string;
  title: string;
  reason: string;
  severity: SeverityLevel;
  targetResources: string[];
  proposedActions: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedAt: string;
  resolvedAt?: string;
  operatorNotes?: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  incidentId?: string;
  category: 'INCIDENT' | 'AGENT' | 'RESOURCE' | 'ROUTE' | 'APPROVAL' | 'SYSTEM' | 'REPLAN';
  actor: string;
  action: string;
  details: string;
  severity?: SeverityLevel;
}

export interface EmergencyBriefing {
  id: string;
  incidentId: string;
  title: string;
  headline: string;
  severity: SeverityLevel;
  location: string;
  affectedCount: number;
  summary: string;
  securityStatus: string;
  medicalStatus: string;
  evacuationRoute: string[];
  assignedUnits: string[];
  publicInstructions: string[];
  internalActions: string[];
  generatedAt: string;
  audioScript?: string;
}

export interface Incident {
  id: string;
  type: IncidentType;
  title: string;
  description: string;
  location: string;
  severity: SeverityLevel;
  severityReason?: string;
  status: IncidentStatus;
  affectedPeople?: number;
  medicalAssistanceRequired?: boolean;
  evacuationRequired?: boolean;
  reportedAt: string;
  assignedResourceIds: string[];
  currentRoute?: CalculatedRoute;
  alternativeRoutes?: CalculatedRoute[];
  approvalRequestId?: string;
  assessments?: AgentAssessment[];
  orchestratorPlan?: {
    goal: string;
    delegations: Record<string, string>;
    reasoning: string;
  };
}

export interface SharedCampusState {
  incidents: Incident[];
  resources: CampusResource[];
  nodes: MapNode[];
  edges: MapEdge[];
  blockedLocations: string[];
  activeRoutes: CalculatedRoute[];
  activeApproval: ApprovalRequest | null;
  toolLogs: ToolExecutionLog[];
  auditLogs: AuditEvent[];
  briefing: EmergencyBriefing | null;
  orchestratorState: OrchestratorLifecycleState;
  activeDemoStep: number;
  isDemoRunning: boolean;
}

export type TwilioCommType = 'CALL' | 'SMS';
export type TwilioCommStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'EXECUTING'
  | 'SENT'
  | 'DELIVERED'
  | 'FAILED'
  | 'SIMULATED';

export interface TwilioCommunicationRecord {
  id: string;
  type: TwilioCommType;
  recipientName: string;
  recipientNumber: string;
  status: TwilioCommStatus;
  message: string;
  incidentId?: string;
  sid?: string;
  timestamp: string;
  error?: string;
  isSimulated?: boolean;
}

export interface EmergencyContact {
  id: string;
  role: string;
  name: string;
  phoneNumber: string;
  department: string;
  channel: 'CALL_AND_SMS' | 'SMS_ONLY' | 'CALL_ONLY';
  priority: number;
}

export interface TwilioSystemStatus {
  configured: boolean;
  demoMode: boolean;
  phoneNumber: string;
  accountSidMasked?: string;
  callsCount: {
    active: number;
    completed: number;
    failed: number;
  };
  smsCount: {
    sent: number;
    failed: number;
  };
}

export interface ActivePhoneCallState {
  callSid: string;
  caller: string;
  status: 'INCOMING' | 'RINGING' | 'IN_PROGRESS' | 'COMPLETED' | 'TERMINATED';
  audioStreaming: boolean;
  isSpeaking: boolean;
  transcripts: {
    speaker: 'CALLER' | 'CERA';
    text: string;
    timestamp: string;
  }[];
  currentIncidentId?: string;
}
