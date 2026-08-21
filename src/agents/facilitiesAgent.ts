import { Incident, AgentAssessment } from '../types/emergency';
import { AgentToolRegistry } from '../tools';

export class FacilitiesAgent {
  private toolRegistry: AgentToolRegistry;

  constructor(toolRegistry: AgentToolRegistry) {
    this.toolRegistry = toolRegistry;
  }

  public async evaluate(incident: Partial<Incident>, delegatedTask?: string): Promise<AgentAssessment> {
    const findings: string[] = [];
    const recommendedResources: string[] = [];
    const recommendedActions: string[] = [];
    const toolsExecuted: string[] = [];

    const loc = incident.location || 'Vignan U-Block';
    const isFire = incident.type === 'FIRE';

    // 1. Tool Call: getFacilityStatus()
    toolsExecuted.push('getFacilityStatus()');
    const facStatus = this.toolRegistry.getFacilityStatus(loc);
    findings.push(`${loc} Substation: Structural integrity nominal, fire alarms triggered.`);

    // 2. Tool Call: getFireResponseTeam()
    toolsExecuted.push('getFireResponseTeam()');
    const fireTeam = this.toolRegistry.getFireResponseTeam();
    if (isFire && fireTeam && fireTeam.status === 'AVAILABLE') {
      recommendedResources.push(fireTeam.id);
      findings.push(`${fireTeam.name} staged at ${fireTeam.location} with Class ABC extinguishers & thermal PPE.`);
      recommendedActions.push(`Deploy ${fireTeam.name} to ${loc} for aggressive fire suppression.`);
    }

    // 3. Tool Call: getMaintenanceTeam()
    toolsExecuted.push('getMaintenanceTeam()');
    const maintTeam = this.toolRegistry.getMaintenanceTeam();
    if (maintTeam && maintTeam.status === 'AVAILABLE') {
      recommendedActions.push(`Dispatch ${maintTeam.name} to isolate electrical breakers and gas manifolds for ${loc}.`);
    }

    // 4. Tool Call: reportHazard()
    if (isFire) {
      toolsExecuted.push('reportHazard()');
      this.toolRegistry.reportHazard('FIRE_STRUCTURAL', loc, incident.severity || 'CRITICAL');
      findings.push(`Hazard Registered: Thermal hotspot detected in ${loc}.`);

      // 5. Tool Call: isolateArea()
      toolsExecuted.push('isolateArea()');
      this.toolRegistry.isolateArea(loc, ['HVAC_SYSTEM', 'MAIN_ELECTRICAL_BUS', 'NATURAL_GAS_LINE']);
      recommendedActions.push(`Trigger immediate HVAC shutdown in ${loc} to prevent smoke recirculation.`);
      recommendedActions.push(`Activate campus fire hydrant ring pressure pump.`);
    }

    return {
      agentType: 'FACILITIES',
      agentName: 'Facilities Agent (Infrastructure-1)',
      status: recommendedResources.length > 0 ? 'ACTION_REQUIRED' : 'STANDBY',
      confidenceScore: 0.96,
      findings,
      recommendedResourceIds: recommendedResources,
      recommendedActions,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      toolsExecuted,
      details: {
        hvacStatus: isFire ? 'SHUTDOWN_EXECUTED' : 'NOMINAL',
        powerStatus: isFire ? 'ISOLATED' : 'ONLINE',
        delegatedTask: delegatedTask || 'Deploy fire suppression and isolate building utility hazards',
      },
    };
  }
}
