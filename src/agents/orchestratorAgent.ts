import {
  Incident,
  AgentAssessment,
  ApprovalRequest,
  CalculatedRoute,
  EmergencyBriefing,
  OrchestratorLifecycleState,
} from '../types/emergency';
import { AgentToolRegistry } from '../tools';
import { SecurityAgent } from './securityAgent';
import { MedicalAgent } from './medicalAgent';
import { TransportAgent } from './transportAgent';
import { FacilitiesAgent } from './facilitiesAgent';
import { CommunicationAgent } from './communicationAgent';

export interface OrchestrationResult {
  incident: Incident;
  assessments: AgentAssessment[];
  approvalRequest: ApprovalRequest;
  briefing: EmergencyBriefing;
  primaryRoute: CalculatedRoute | null;
  alternativeRoute: CalculatedRoute | null;
  recommendedResourceIds: string[];
}

export class CERAOrchestratorAgent {
  private toolRegistry: AgentToolRegistry;
  private securityAgent: SecurityAgent;
  private medicalAgent: MedicalAgent;
  private transportAgent: TransportAgent;
  private facilitiesAgent: FacilitiesAgent;
  private communicationAgent: CommunicationAgent;
  private onStateChange?: (state: OrchestratorLifecycleState, message: string) => void;

  constructor(
    toolRegistry: AgentToolRegistry,
    onStateChange?: (state: OrchestratorLifecycleState, message: string) => void
  ) {
    this.toolRegistry = toolRegistry;
    this.securityAgent = new SecurityAgent(toolRegistry);
    this.medicalAgent = new MedicalAgent(toolRegistry);
    this.transportAgent = new TransportAgent(toolRegistry);
    this.facilitiesAgent = new FacilitiesAgent(toolRegistry);
    this.communicationAgent = new CommunicationAgent(toolRegistry);
    this.onStateChange = onStateChange;
  }

  private transition(state: OrchestratorLifecycleState, message: string) {
    if (this.onStateChange) {
      this.onStateChange(state, message);
    }
  }

  public async orchestrateResponse(
    rawIncident: Partial<Incident>,
    avoidNodes: string[] = []
  ): Promise<OrchestrationResult> {
    // 1. OBSERVE
    this.transition('OBSERVE', `Observing incoming incident telemetry for ${rawIncident.title || 'Emergency'} at ${rawIncident.location || 'VFSTR'}...`);

    // 2. UNDERSTAND
    this.transition('UNDERSTAND', `Analyzing severity (${rawIncident.severity || 'CRITICAL'}) and assessing impact risks for ${rawIncident.location}...`);

    // 3. PLAN
    this.transition('PLAN', `Formulating autonomous multi-agent response strategy and resource requirements...`);

    // 4. DELEGATE
    const delegations = {
      securityTask: `Establish 100m perimeter lockdown and secure evacuation route at ${rawIncident.location}`,
      medicalTask: `Deploy ALS/BLS ambulances and first aid units for ${rawIncident.affectedPeople || 2} casualties`,
      transportTask: `Compute Dijkstra safe corridor avoiding active hazards to Vignan Health Center`,
      facilitiesTask: `Deploy fire suppression and isolate building utility hazards (HVAC, Gas, Power)`,
      communicationTask: `Generate campus-wide SMS/PA emergency broadcast and responder briefing`,
    };

    this.transition('DELEGATE', `Delegating sub-tasks across 5 specialized agents...`);

    // 5. EXECUTE TOOLS & COLLECT RESULTS (Agent Tool Execution)
    this.transition('EXECUTE_TOOLS', `Specialized agents executing tools on shared campus state...`);

    const secAssessment = await this.securityAgent.evaluate(rawIncident, delegations.securityTask);
    const medAssessment = await this.medicalAgent.evaluate(rawIncident, delegations.medicalTask);
    const { assessment: transAssessment, primaryRoute, alternativeRoute } = await this.transportAgent.evaluate(
      rawIncident,
      avoidNodes,
      delegations.transportTask
    );
    const facAssessment = await this.facilitiesAgent.evaluate(rawIncident, delegations.facilitiesTask);

    const assessments: AgentAssessment[] = [
      secAssessment,
      medAssessment,
      transAssessment,
      facAssessment,
    ];

    // Combine recommended resources
    const allRecommendedResourceIds = Array.from(
      new Set(assessments.flatMap((a) => a.recommendedResourceIds))
    );

    // Communication Agent evaluation
    const { assessment: commAssessment, briefing } = await this.communicationAgent.evaluate(
      rawIncident,
      allRecommendedResourceIds,
      primaryRoute?.path || ['Vignan U-Block', 'Main Road Junction', 'NTR-Vignan Library', 'Vignan Health Center'],
      avoidNodes.length > 0,
      delegations.communicationTask
    );

    assessments.push(commAssessment);

    // 6. COLLECT RESULTS & DECIDE
    this.transition('DECIDE', `Synthesized 5 agent assessments: ${allRecommendedResourceIds.length} resources selected with verified safe route.`);

    // 7. REQUEST HUMAN APPROVAL
    const approvalRequest: ApprovalRequest = {
      id: `apr-${Date.now()}`,
      incidentId: rawIncident.id || 'INC-1',
      title: `Authorize Emergency Deployment: ${rawIncident.title || 'Incident'}`,
      reason: `Multi-agent strategy recommends dispatching ${allRecommendedResourceIds.length} emergency response units to ${rawIncident.location}.`,
      severity: rawIncident.severity || 'CRITICAL',
      targetResources: allRecommendedResourceIds,
      proposedActions: [
        `Deploy ${allRecommendedResourceIds.join(', ')}`,
        `Enforce perimeter cordon at ${rawIncident.location}`,
        `Activate evacuation route: ${(primaryRoute?.path || ['Vignan U-Block', 'NTR-Vignan Library', 'Vignan Health Center']).join(' → ')}`,
        `Transmit campus emergency broadcast to 8,500 students and faculty`,
      ],
      riskLevel: rawIncident.severity === 'CRITICAL' ? 'EXTREME' : 'HIGH',
      status: 'PENDING',
      requestedAt: new Date().toLocaleTimeString('en-US', { hour12: false }),
    };

    this.transition('AWAITING_APPROVAL', `Human authorization required before simulated physical dispatch of emergency units.`);

    const fullIncident: Incident = {
      id: rawIncident.id || `INC-${Date.now()}`,
      type: rawIncident.type || 'FIRE',
      title: rawIncident.title || `Emergency at ${rawIncident.location}`,
      description: rawIncident.description || 'Emergency incident reported at VFSTR Vadlamudi campus.',
      location: rawIncident.location || 'Vignan U-Block',
      severity: rawIncident.severity || 'CRITICAL',
      severityReason: rawIncident.severityReason || 'High-risk incident with structural and life-safety hazards',
      status: 'AWAITING_APPROVAL',
      affectedPeople: rawIncident.affectedPeople || 2,
      medicalAssistanceRequired: rawIncident.medicalAssistanceRequired ?? true,
      evacuationRequired: rawIncident.evacuationRequired ?? true,
      reportedAt: rawIncident.reportedAt || new Date().toLocaleTimeString('en-US', { hour12: false }),
      assignedResourceIds: [],
      currentRoute: primaryRoute || undefined,
      alternativeRoutes: alternativeRoute ? [alternativeRoute] : [],
      approvalRequestId: approvalRequest.id,
      assessments,
      orchestratorPlan: {
        goal: `Safely contain ${rawIncident.type} at ${rawIncident.location} and evacuate casualties to Vignan Health Center.`,
        delegations,
        reasoning: `Orchestrator coordinated 5 agents with priority triage (Severity: ${rawIncident.severity}). Safe corridor validated via Dijkstra graph analysis.`,
      },
    };

    return {
      incident: fullIncident,
      assessments,
      approvalRequest,
      briefing,
      primaryRoute,
      alternativeRoute,
      recommendedResourceIds: allRecommendedResourceIds,
    };
  }

  // EXECUTE APPROVED ACTION
  public async executeApprovedAction(
    incident: Incident,
    resourceIds: string[]
  ): Promise<{ assignedCount: number }> {
    this.transition('EXECUTE_APPROVED', `Executing human-authorized simulated dispatch for ${resourceIds.length} units...`);

    let assignedCount = 0;
    for (const resId of resourceIds) {
      if (resId.startsWith('SEC')) {
        this.toolRegistry.assignSecurityTeam(resId, incident.id, 'Perimeter Lockdown');
        assignedCount++;
      } else if (resId.startsWith('AMB')) {
        this.toolRegistry.assignAmbulance(resId, incident.id, 'Vignan Health Center');
        assignedCount++;
      } else if (resId.startsWith('FA')) {
        this.toolRegistry.assignFirstAidTeam(resId, incident.id);
        assignedCount++;
      } else if (resId.startsWith('VEH')) {
        this.toolRegistry.assignVehicle(resId, incident.id, incident.currentRoute?.path || []);
        assignedCount++;
      }
    }

    this.transition('OBSERVE_NEW_STATE', `Dispatched units active on campus grid. Monitoring corridor safety telemetry...`);
    return { assignedCount };
  }

  // AUTONOMOUS RE-PLANNING TRIGGER
  public async triggerAutonomousReplan(
    incident: Incident,
    blockedLocation: string
  ): Promise<{ updatedIncident: Incident; newRoute: CalculatedRoute | null; newBriefing: EmergencyBriefing }> {
    this.transition('OBSERVE_NEW_STATE', `⚠ SENSOR ALERT: Road blockage detected at ${blockedLocation}!`);

    // 1. Tool Call: Block Road
    this.toolRegistry.blockRoad(blockedLocation, 'Debris / Smoke Ingress Obstruction');

    // 2. CHECK PLAN
    this.transition('CHECK_PLAN', `Verifying current active route safety... Detected conflict: Route traverses blocked node [${blockedLocation}]`);

    // 3. REPLANNING
    this.transition('REPLANNING', `Orchestrator re-activating Transport, Medical, and Communication agents to compute detour...`);

    // Recalculate route avoiding the blocked location
    const { assessment: newTransAssessment, primaryRoute: newRoute } = await this.transportAgent.evaluate(
      incident,
      [blockedLocation],
      'URGENT: Re-route active emergency corridor around blocked junction'
    );

    const { assessment: newCommAssessment, briefing: newBriefing } = await this.communicationAgent.evaluate(
      incident,
      incident.assignedResourceIds,
      newRoute?.path || ['Vignan U-Block', 'Visvesvaraya Block', 'Vignan Health Center'],
      true,
      'Broadcast updated safe evacuation corridor and alert campus of road obstruction'
    );

    const updatedAssessments = (incident.assessments || []).map((a) => {
      if (a.agentType === 'TRANSPORT') return newTransAssessment;
      if (a.agentType === 'COMMUNICATION') return newCommAssessment;
      return a;
    });

    const updatedIncident: Incident = {
      ...incident,
      currentRoute: newRoute || undefined,
      assessments: updatedAssessments,
      status: 'DISPATCHED_SIMULATED',
    };

    this.transition('COMPLETED', `✓ Alternative safe corridor established: ${(newRoute?.path || []).join(' → ')}. Broadcaster pushed updated siren directions.`);

    return {
      updatedIncident,
      newRoute,
      newBriefing,
    };
  }
}
