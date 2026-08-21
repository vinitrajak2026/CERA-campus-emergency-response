import { Incident, AgentAssessment } from '../types/emergency';
import { AgentToolRegistry } from '../tools';

export class MedicalAgent {
  private toolRegistry: AgentToolRegistry;

  constructor(toolRegistry: AgentToolRegistry) {
    this.toolRegistry = toolRegistry;
  }

  public async evaluate(incident: Partial<Incident>, delegatedTask?: string): Promise<AgentAssessment> {
    const findings: string[] = [];
    const recommendedResources: string[] = [];
    const recommendedActions: string[] = [];
    const toolsExecuted: string[] = [];

    // 1. Tool Call: getHealthCenter()
    toolsExecuted.push('getHealthCenter()');
    const healthCenter = this.toolRegistry.getHealthCenter();
    findings.push(`${healthCenter.name}: 4 trauma resuscitation bays online, on-duty physician on standby.`);

    // 2. Tool Call: calculateMedicalPriority()
    toolsExecuted.push('calculateMedicalPriority()');
    const casualties = incident.affectedPeople || (incident.type === 'FIRE' ? 2 : 1);
    const isBurn = incident.type === 'FIRE';
    const isUnconscious = incident.severity === 'CRITICAL';
    const medPriority = this.toolRegistry.calculateMedicalPriority(casualties, isBurn, isUnconscious);
    findings.push(`Casualty Assessment: ${casualties} casualty(ies) triage rating = ${medPriority.priority}.`);

    // 3. Tool Call: getAmbulances()
    toolsExecuted.push('getAmbulances()');
    const ambulances = this.toolRegistry.getAmbulances();
    const availableAmbulances = ambulances.filter((a) => a.status === 'AVAILABLE');

    // Pick Ambulance 2 or Ambulance 1 if available
    const primaryAmbulance = availableAmbulances.find((a) => a.id === 'AMB-2') || availableAmbulances[0];
    if (primaryAmbulance) {
      recommendedResources.push(primaryAmbulance.id);
      findings.push(`Selected ${primaryAmbulance.name} (${primaryAmbulance.location}) for rapid patient transport.`);
      recommendedActions.push(`Dispatch ${primaryAmbulance.name} to ${incident.location || 'site'} for casualty extraction.`);
    } else {
      findings.push('CRITICAL: No campus ambulances available! Alerting Guntur/Tenali 108 emergency network.');
      recommendedActions.push('Request mutual-aid 108 ambulance dispatch to Gate 4.');
    }

    // 4. Tool Call: getFirstAidTeams()
    toolsExecuted.push('getFirstAidTeams()');
    const faTeams = this.toolRegistry.getFirstAidTeams();
    const availableFA = faTeams.filter((f) => f.status === 'AVAILABLE');
    const primaryFA = availableFA.find((f) => f.id === 'FA-1') || availableFA[0];

    if (primaryFA) {
      recommendedResources.push(primaryFA.id);
      findings.push(`Selected ${primaryFA.name} for forward triage & burn stabilization.`);
      recommendedActions.push(`Deploy ${primaryFA.name} to establish forward medical triage.`);
    }

    recommendedActions.push(`Prepare Vignan Health Center trauma bay for incoming casualty transit.`);

    return {
      agentType: 'MEDICAL',
      agentName: 'Medical Agent (LifeCare-1)',
      status: 'ACTION_REQUIRED',
      confidenceScore: 0.99,
      findings,
      recommendedResourceIds: recommendedResources,
      recommendedActions,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      toolsExecuted,
      details: {
        priorityLevel: medPriority.priority,
        casualtiesEstimated: casualties,
        destinationFacility: healthCenter.name,
        delegatedTask: delegatedTask || 'Deploy ambulance and first aid units for casualty triage',
      },
    };
  }
}
