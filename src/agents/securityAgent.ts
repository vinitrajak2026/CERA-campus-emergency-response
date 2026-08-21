import { Incident, AgentAssessment } from '../types/emergency';
import { AgentToolRegistry } from '../tools';

export class SecurityAgent {
  private toolRegistry: AgentToolRegistry;

  constructor(toolRegistry: AgentToolRegistry) {
    this.toolRegistry = toolRegistry;
  }

  public async evaluate(incident: Partial<Incident>, delegatedTask?: string): Promise<AgentAssessment> {
    const findings: string[] = [];
    const recommendedResources: string[] = [];
    const recommendedActions: string[] = [];
    const toolsExecuted: string[] = [];

    // 1. Tool Call: getSecurityTeams()
    toolsExecuted.push('getSecurityTeams()');
    const secTeams = this.toolRegistry.getSecurityTeams();
    const availableTeams = secTeams.filter((t) => t.status === 'AVAILABLE');

    findings.push(`Security Fleet Scan: ${availableTeams.length} / ${secTeams.length} teams available for assignment.`);

    // 2. Select appropriate team
    const loc = incident.location || 'Vignan U-Block';
    const isCritical = incident.severity === 'CRITICAL' || incident.severity === 'HIGH' || incident.type === 'FIRE';

    let primaryTeam = availableTeams.find((t) => t.id === 'SEC-A') || availableTeams[0];

    if (primaryTeam) {
      recommendedResources.push(primaryTeam.id);
      findings.push(`Assigned ${primaryTeam.name} (${primaryTeam.location}) for tactical perimeter control.`);
      recommendedActions.push(`Deploy ${primaryTeam.name} to establish a 100m containment perimeter around ${loc}.`);
    } else {
      findings.push('ALERT: All on-duty security teams engaged. Requesting immediate gate reinforcement.');
      recommendedActions.push('Recall off-duty security patrol and lock down outer campus gates.');
    }

    // 3. Tool Call: createPerimeter()
    toolsExecuted.push('createPerimeter()');
    const radius = isCritical ? 100 : 50;
    const perim = this.toolRegistry.createPerimeter(loc, radius);
    findings.push(`Tactical cordon radius: ${perim.radiusMeters}m with 4 access control checkpoints.`);

    // 4. Tool Call: restrictArea()
    toolsExecuted.push('restrictArea()');
    this.toolRegistry.restrictArea(loc, `${incident.type} emergency in progress`);
    recommendedActions.push(`Restrict ${loc} to authorized emergency responders only.`);
    recommendedActions.push('Clear primary thoroughfare for incoming ambulance and fire vehicles.');

    return {
      agentType: 'SECURITY',
      agentName: 'Security Agent (Shield-1)',
      status: recommendedResources.length > 0 ? 'ACTION_REQUIRED' : 'STANDBY',
      confidenceScore: 0.98,
      findings,
      recommendedResourceIds: recommendedResources,
      recommendedActions,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      toolsExecuted,
      details: {
        perimeterRadius: radius,
        lockdownStatus: isCritical ? 'LEVEL_1_LOCKDOWN' : 'ADVISORY_RESTRICTION',
        assignedTeamId: primaryTeam?.id,
        delegatedTask: delegatedTask || 'Establish perimeter lockdown and secure evacuation route',
      },
    };
  }
}
