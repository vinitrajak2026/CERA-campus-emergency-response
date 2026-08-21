import { Incident, AgentAssessment, CalculatedRoute } from '../types/emergency';
import { AgentToolRegistry } from '../tools';

export class TransportAgent {
  private toolRegistry: AgentToolRegistry;

  constructor(toolRegistry: AgentToolRegistry) {
    this.toolRegistry = toolRegistry;
  }

  public async evaluate(
    incident: Partial<Incident>,
    avoidNodes: string[] = [],
    delegatedTask?: string
  ): Promise<{ assessment: AgentAssessment; primaryRoute: CalculatedRoute | null; alternativeRoute: CalculatedRoute | null }> {
    const findings: string[] = [];
    const recommendedResources: string[] = [];
    const recommendedActions: string[] = [];
    const toolsExecuted: string[] = [];

    // 1. Tool Call: getCampusRoads()
    toolsExecuted.push('getCampusRoads()');
    const roadStatus = this.toolRegistry.getCampusRoads();
    findings.push(`Campus Grid Status: ${roadStatus.totalRoads} corridors active, ${roadStatus.blockedCount} blocked segments.`);

    // 2. Tool Call: getCampusVehicles()
    toolsExecuted.push('getCampusVehicles()');
    const vehicles = this.toolRegistry.getCampusVehicles();
    const availableVehicles = vehicles.filter((v) => v.status === 'AVAILABLE');

    const origin = incident.location || 'Vignan U-Block';
    const destination = 'Vignan Health Center';

    // 3. Tool Call: calculateSafeRoute() (Primary)
    toolsExecuted.push('calculateSafeRoute(Primary)');
    const primaryRoute = this.toolRegistry.calculateSafeRoute(origin, destination, avoidNodes);

    // 4. Tool Call: calculateSafeRoute() (Alternative / Backup via Auditorium or Gate 4)
    toolsExecuted.push('calculateSafeRoute(Alternative)');
    let alternativeRoute: CalculatedRoute | null = null;

    if (primaryRoute && primaryRoute.path.length > 2) {
      // Find route avoiding first intermediate point
      const midPoint = primaryRoute.path[1];
      alternativeRoute = this.toolRegistry.calculateSafeRoute(origin, destination, [...avoidNodes, midPoint]);
    }

    if (!alternativeRoute) {
      alternativeRoute = this.toolRegistry.calculateSafeRoute(origin, 'Vignan University Auditorium', avoidNodes);
    }

    if (primaryRoute) {
      findings.push(`Safe Transit Corridor: ${primaryRoute.path.join(' → ')} (${primaryRoute.totalDistanceMeters}m, ~${primaryRoute.estimatedMinutes} min).`);
      recommendedActions.push(`Direct all emergency responders and evacuees via: ${primaryRoute.path.join(' → ')}.`);
    } else {
      findings.push(`CRITICAL ALERT: No safe corridor found from ${origin} to ${destination}! Rerouting to emergency shelter.`);
      recommendedActions.push('Hold evacuees at localized safe haven until pathway clearance team breaches roadblock.');
    }

    if (alternativeRoute) {
      findings.push(`Standby Alternate Corridor: ${alternativeRoute.path.join(' → ')} (${alternativeRoute.totalDistanceMeters}m).`);
    }

    if (availableVehicles.length > 0 && incident.affectedPeople && incident.affectedPeople > 4) {
      recommendedResources.push(availableVehicles[0].id);
      recommendedActions.push(`Mobilize ${availableVehicles[0].name} for mass shuttle transport.`);
    }

    const assessment: AgentAssessment = {
      agentType: 'TRANSPORT',
      agentName: 'Transport Agent (Navigator-1)',
      status: primaryRoute ? 'ACTION_REQUIRED' : 'STANDBY',
      confidenceScore: 0.97,
      findings,
      recommendedResourceIds: recommendedResources,
      recommendedActions,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      toolsExecuted,
      details: {
        primaryRoute,
        alternativeRoute,
        destination,
        delegatedTask: delegatedTask || 'Calculate safe emergency corridors and monitor roadblocks',
      },
    };

    return { assessment, primaryRoute, alternativeRoute };
  }
}
