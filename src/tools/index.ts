import {
  CampusResource,
  MapNode,
  MapEdge,
  CalculatedRoute,
  ToolExecutionLog,
  AgentRole,
  EmergencyBriefing,
  Incident,
} from '../types/emergency';

export class AgentToolRegistry {
  private resources: CampusResource[];
  private nodes: MapNode[];
  private edges: MapEdge[];
  private logCollector: (log: ToolExecutionLog) => void;

  constructor(
    resources: CampusResource[],
    nodes: MapNode[],
    edges: MapEdge[],
    logCollector: (log: ToolExecutionLog) => void
  ) {
    this.resources = resources;
    this.nodes = nodes;
    this.edges = edges;
    this.logCollector = logCollector;
  }

  public updateState(resources: CampusResource[], nodes: MapNode[], edges: MapEdge[]) {
    this.resources = resources;
    this.nodes = nodes;
    this.edges = edges;
  }

  private recordToolLog(
    agentRole: AgentRole,
    toolName: string,
    parameters: Record<string, any>,
    result: any,
    startTime: number,
    status: 'SUCCESS' | 'CONFLICT' | 'FAILURE' = 'SUCCESS',
    reasoningNote?: string
  ): ToolExecutionLog {
    const durationMs = Math.max(1, Date.now() - startTime);
    const log: ToolExecutionLog = {
      id: `tool-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      agentRole,
      toolName,
      parameters,
      result,
      durationMs,
      status,
      reasoningNote,
    };
    this.logCollector(log);
    return log;
  }

  // ==========================================
  // 1. SECURITY AGENT TOOLS
  // ==========================================

  public getSecurityTeams(): CampusResource[] {
    const start = Date.now();
    const teams = this.resources.filter((r) => r.type === 'SECURITY');
    this.recordToolLog(
      'SECURITY',
      'getSecurityTeams()',
      {},
      teams.map((t) => ({ id: t.id, name: t.name, status: t.status, location: t.location })),
      start,
      'SUCCESS',
      `Retrieved ${teams.length} campus security teams.`
    );
    return teams;
  }

  public getSecurityTeamStatus(teamId: string): CampusResource | null {
    const start = Date.now();
    const team = this.resources.find((r) => r.id === teamId || r.name.toLowerCase() === teamId.toLowerCase()) || null;
    this.recordToolLog(
      'SECURITY',
      'getSecurityTeamStatus()',
      { teamId },
      team ? { id: team.id, status: team.status, location: team.location } : { error: 'Not found' },
      start,
      team ? 'SUCCESS' : 'FAILURE'
    );
    return team;
  }

  public assignSecurityTeam(teamId: string, incidentId: string, task: string): boolean {
    const start = Date.now();
    const team = this.resources.find((r) => r.id === teamId || r.name.toLowerCase() === teamId.toLowerCase());
    if (!team) {
      this.recordToolLog('SECURITY', 'assignSecurityTeam()', { teamId, incidentId, task }, { success: false, reason: 'Team not found' }, start, 'FAILURE');
      return false;
    }
    if (team.status === 'BUSY' || team.status === 'UNAVAILABLE') {
      this.recordToolLog('SECURITY', 'assignSecurityTeam()', { teamId, incidentId, task }, { success: false, currentStatus: team.status }, start, 'CONFLICT', `Cannot assign: team ${team.name} is currently ${team.status}`);
      return false;
    }
    team.status = 'ASSIGNED';
    team.assignedIncidentId = incidentId;
    this.recordToolLog('SECURITY', 'assignSecurityTeam()', { teamId: team.id, incidentId, task }, { success: true, newStatus: 'ASSIGNED', deployedLocation: team.location }, start, 'SUCCESS', `Assigned ${team.name} to ${task}`);
    return true;
  }

  public createPerimeter(location: string, radiusMeters: number): { location: string; radiusMeters: number; status: string } {
    const start = Date.now();
    const res = { location, radiusMeters, status: 'PERIMETER_ESTABLISHED', checkpointCount: 4 };
    this.recordToolLog('SECURITY', 'createPerimeter()', { location, radiusMeters }, res, start, 'SUCCESS', `Established ${radiusMeters}m perimeter cordons around ${location}`);
    return res;
  }

  public restrictArea(location: string, reason: string): { location: string; restricted: boolean; reason: string } {
    const start = Date.now();
    const res = { location, restricted: true, reason, accessLevel: 'EMERGENCY_RESPONDERS_ONLY' };
    this.recordToolLog('SECURITY', 'restrictArea()', { location, reason }, res, start, 'SUCCESS', `Area ${location} restricted: ${reason}`);
    return res;
  }

  // ==========================================
  // 2. MEDICAL AGENT TOOLS
  // ==========================================

  public getAmbulances(): CampusResource[] {
    const start = Date.now();
    const ambulances = this.resources.filter((r) => r.type === 'MEDICAL' && r.name.toLowerCase().includes('ambulance'));
    const availableCount = ambulances.filter((a) => a.status === 'AVAILABLE').length;
    this.recordToolLog(
      'MEDICAL',
      'getAmbulances()',
      {},
      ambulances.map((a) => ({ id: a.id, name: a.name, status: a.status, location: a.location, capabilities: a.capabilities })),
      start,
      availableCount > 0 ? 'SUCCESS' : 'CONFLICT',
      availableCount > 0 ? `Found ${availableCount} available ambulance(s).` : 'No ambulance currently available!'
    );
    return ambulances;
  }

  public getFirstAidTeams(): CampusResource[] {
    const start = Date.now();
    const teams = this.resources.filter((r) => r.type === 'MEDICAL' && r.name.toLowerCase().includes('first aid'));
    this.recordToolLog(
      'MEDICAL',
      'getFirstAidTeams()',
      {},
      teams.map((t) => ({ id: t.id, name: t.name, status: t.status, location: t.location })),
      start,
      'SUCCESS'
    );
    return teams;
  }

  public getHealthCenter(): { name: string; location: string; traumaBaysAvailable: number; onDutyDoctor: boolean } {
    const start = Date.now();
    const res = {
      name: 'Vignan Health Center',
      location: 'Vignan Health Center',
      traumaBaysAvailable: 4,
      onDutyDoctor: true,
      oxygenSupplyReady: true,
    };
    this.recordToolLog('MEDICAL', 'getHealthCenter()', {}, res, start, 'SUCCESS', 'Vignan Health Center trauma readiness verified.');
    return res;
  }

  public assignAmbulance(ambulanceId: string, incidentId: string, destination: string): boolean {
    const start = Date.now();
    const amb = this.resources.find((r) => r.id === ambulanceId || r.name.toLowerCase() === ambulanceId.toLowerCase());
    if (!amb) {
      this.recordToolLog('MEDICAL', 'assignAmbulance()', { ambulanceId, incidentId, destination }, { success: false, reason: 'Ambulance not found' }, start, 'FAILURE');
      return false;
    }
    if (amb.status !== 'AVAILABLE') {
      this.recordToolLog('MEDICAL', 'assignAmbulance()', { ambulanceId, incidentId, destination }, { success: false, status: amb.status }, start, 'CONFLICT', `Ambulance ${amb.name} is ${amb.status}`);
      return false;
    }
    amb.status = 'ASSIGNED';
    amb.assignedIncidentId = incidentId;
    this.recordToolLog('MEDICAL', 'assignAmbulance()', { ambulanceId: amb.id, incidentId, destination }, { success: true, assignedUnit: amb.name, destination }, start, 'SUCCESS', `Dispatched ${amb.name} to ${destination}`);
    return true;
  }

  public assignFirstAidTeam(teamId: string, incidentId: string): boolean {
    const start = Date.now();
    const team = this.resources.find((r) => r.id === teamId || r.name.toLowerCase() === teamId.toLowerCase());
    if (!team || team.status !== 'AVAILABLE') {
      this.recordToolLog('MEDICAL', 'assignFirstAidTeam()', { teamId, incidentId }, { success: false }, start, 'CONFLICT');
      return false;
    }
    team.status = 'ASSIGNED';
    team.assignedIncidentId = incidentId;
    this.recordToolLog('MEDICAL', 'assignFirstAidTeam()', { teamId: team.id, incidentId }, { success: true, teamName: team.name }, start, 'SUCCESS', `Deployed ${team.name} for on-site triage.`);
    return true;
  }

  public calculateMedicalPriority(casualties: number, isBurn: boolean, isUnconscious: boolean): { priority: string; score: number; recommendedUnits: string[] } {
    const start = Date.now();
    let priority = 'MEDIUM';
    let score = casualties * 10;
    if (isBurn || isUnconscious || casualties >= 2) {
      priority = 'CRITICAL (RED)';
      score += 50;
    }
    const res = {
      priority,
      score,
      recommendedUnits: priority.includes('CRITICAL') ? ['Ambulance 1 (ALS)', 'First Aid Team 1'] : ['First Aid Team 2'],
    };
    this.recordToolLog('MEDICAL', 'calculateMedicalPriority()', { casualties, isBurn, isUnconscious }, res, start, 'SUCCESS', `Calculated triage rating: ${priority}`);
    return res;
  }

  // ==========================================
  // 3. TRANSPORT AGENT TOOLS
  // ==========================================

  public getCampusVehicles(): CampusResource[] {
    const start = Date.now();
    const vehicles = this.resources.filter((r) => r.type === 'TRANSPORT');
    this.recordToolLog('TRANSPORT', 'getCampusVehicles()', {}, vehicles.map((v) => ({ id: v.id, name: v.name, status: v.status })), start, 'SUCCESS');
    return vehicles;
  }

  public getVehicleStatus(vehicleId: string): CampusResource | null {
    const start = Date.now();
    const veh = this.resources.find((r) => r.id === vehicleId || r.name.toLowerCase() === vehicleId.toLowerCase()) || null;
    this.recordToolLog('TRANSPORT', 'getVehicleStatus()', { vehicleId }, veh ? { id: veh.id, status: veh.status } : null, start, veh ? 'SUCCESS' : 'FAILURE');
    return veh;
  }

  public getCampusRoads(): { totalRoads: number; blockedCount: number; blockedList: string[] } {
    const start = Date.now();
    const blockedNodes = this.nodes.filter((n) => n.isBlocked).map((n) => n.name);
    const blockedEdges = this.edges.filter((e) => e.isBlocked).map((e) => `${e.from} ↔ ${e.to}`);
    const res = {
      totalRoads: this.edges.length,
      blockedCount: blockedNodes.length + blockedEdges.length,
      blockedList: [...blockedNodes, ...blockedEdges],
    };
    this.recordToolLog('TRANSPORT', 'getCampusRoads()', {}, res, start, 'SUCCESS');
    return res;
  }

  public calculateSafeRoute(fromLocation: string, toLocation: string, avoidLocations: string[] = []): CalculatedRoute | null {
    const start = Date.now();
    // Dijkstra path calculation on VFSTR campus graph
    const startNode = this.findClosestNode(fromLocation);
    const targetNode = this.findClosestNode(toLocation);

    if (!startNode || !targetNode) {
      this.recordToolLog('TRANSPORT', 'calculateSafeRoute()', { fromLocation, toLocation }, { error: 'Node not found' }, start, 'FAILURE');
      return null;
    }

    const blockedSet = new Set([
      ...this.nodes.filter((n) => n.isBlocked).map((n) => n.id),
      ...avoidLocations,
    ]);

    const distances: Map<string, number> = new Map();
    const previous: Map<string, string | null> = new Map();
    const unvisited: Set<string> = new Set();

    this.nodes.forEach((n) => {
      distances.set(n.id, Infinity);
      previous.set(n.id, null);
      if (!blockedSet.has(n.id) || n.id === startNode.id) {
        unvisited.add(n.id);
      }
    });

    distances.set(startNode.id, 0);

    while (unvisited.size > 0) {
      let current: string | null = null;
      let minDistance = Infinity;

      unvisited.forEach((nodeId) => {
        const dist = distances.get(nodeId) ?? Infinity;
        if (dist < minDistance) {
          minDistance = dist;
          current = nodeId;
        }
      });

      if (!current || minDistance === Infinity || current === targetNode.id) {
        break;
      }

      unvisited.delete(current);

      const adjacentEdges = this.edges.filter(
        (e) => (e.from === current || e.to === current) && !e.isBlocked
      );

      for (const edge of adjacentEdges) {
        const neighborId = edge.from === current ? edge.to : edge.from;
        if (!unvisited.has(neighborId)) continue;

        const newDist = (distances.get(current) || 0) + edge.distanceMeters;
        if (newDist < (distances.get(neighborId) ?? Infinity)) {
          distances.set(neighborId, newDist);
          previous.set(neighborId, current);
        }
      }
    }

    const path: string[] = [];
    let curr: string | null = targetNode.id;
    while (curr) {
      path.unshift(curr);
      curr = previous.get(curr) || null;
    }

    if (path.length <= 1 && startNode.id !== targetNode.id) {
      this.recordToolLog('TRANSPORT', 'calculateSafeRoute()', { fromLocation, toLocation, avoidLocations }, { error: 'No safe corridor found' }, start, 'CONFLICT', 'Path is completely obstructed by barriers.');
      return null;
    }

    const totalDistanceMeters = distances.get(targetNode.id) || 450;
    const estimatedMinutes = Math.max(1, Math.round((totalDistanceMeters / 1000) * 12));
    const waypoints = path.map((pId) => {
      const node = this.nodes.find((n) => n.id === pId);
      return {
        id: pId,
        name: node?.name || pId,
        x: node?.coordinates.x || 50,
        y: node?.coordinates.y || 50,
      };
    });

    const route: CalculatedRoute = {
      path,
      totalDistanceMeters,
      estimatedMinutes,
      isClear: true,
      avoidedNodes: Array.from(blockedSet),
      waypoints,
    };

    this.recordToolLog(
      'TRANSPORT',
      'calculateSafeRoute()',
      { fromLocation, toLocation, avoidLocations },
      { path: route.path.join(' → '), totalDistanceMeters, estimatedMinutes },
      start,
      'SUCCESS',
      `Calculated safe corridor: ${route.path.join(' → ')} (${totalDistanceMeters}m)`
    );

    return route;
  }

  public blockRoad(roadOrNodeId: string, reason: string): boolean {
    const start = Date.now();
    let affected = false;
    const node = this.nodes.find((n) => n.id === roadOrNodeId || n.name.toLowerCase() === roadOrNodeId.toLowerCase());
    if (node) {
      node.isBlocked = true;
      node.blockReason = reason;
      affected = true;
    }
    const edge = this.edges.find((e) => `${e.from}-${e.to}` === roadOrNodeId || `${e.to}-${e.from}` === roadOrNodeId);
    if (edge) {
      edge.isBlocked = true;
      edge.blockReason = reason;
      affected = true;
    }
    this.recordToolLog('TRANSPORT', 'blockRoad()', { roadOrNodeId, reason }, { success: affected, roadOrNodeId, reason }, start, 'SUCCESS', `Blocked ${roadOrNodeId}: ${reason}`);
    return affected;
  }

  public unblockRoad(roadOrNodeId: string): boolean {
    const start = Date.now();
    const node = this.nodes.find((n) => n.id === roadOrNodeId || n.name.toLowerCase() === roadOrNodeId.toLowerCase());
    if (node) {
      node.isBlocked = false;
      node.blockReason = undefined;
    }
    this.recordToolLog('TRANSPORT', 'unblockRoad()', { roadOrNodeId }, { success: true }, start, 'SUCCESS', `Cleared obstruction at ${roadOrNodeId}`);
    return true;
  }

  public assignVehicle(vehicleId: string, incidentId: string, route: string[]): boolean {
    const start = Date.now();
    const veh = this.resources.find((r) => r.id === vehicleId || r.name.toLowerCase() === vehicleId.toLowerCase());
    if (!veh || veh.status !== 'AVAILABLE') {
      this.recordToolLog('TRANSPORT', 'assignVehicle()', { vehicleId, incidentId }, { success: false }, start, 'CONFLICT');
      return false;
    }
    veh.status = 'ASSIGNED';
    veh.assignedIncidentId = incidentId;
    this.recordToolLog('TRANSPORT', 'assignVehicle()', { vehicleId: veh.id, incidentId, route }, { success: true, vehicle: veh.name }, start, 'SUCCESS', `Dispatched ${veh.name} along route ${route.join(' → ')}`);
    return true;
  }

  // ==========================================
  // 4. FACILITIES AGENT TOOLS
  // ==========================================

  public getFacilityStatus(location: string): { location: string; fireAlarmActive: boolean; powerIsolated: boolean; hvacOnline: boolean } {
    const start = Date.now();
    const res = {
      location,
      fireAlarmActive: true,
      powerIsolated: false,
      hvacOnline: true,
      structuralStatus: 'STABLE',
    };
    this.recordToolLog('FACILITIES', 'getFacilityStatus()', { location }, res, start, 'SUCCESS');
    return res;
  }

  public getFireResponseTeam(): CampusResource | null {
    const start = Date.now();
    const team = this.resources.find((r) => r.id === 'FAC-FIRE' || r.name.toLowerCase().includes('fire')) || null;
    this.recordToolLog('FACILITIES', 'getFireResponseTeam()', {}, team ? { id: team.id, name: team.name, status: team.status } : null, start, team?.status === 'AVAILABLE' ? 'SUCCESS' : 'CONFLICT');
    return team;
  }

  public getMaintenanceTeam(): CampusResource | null {
    const start = Date.now();
    const team = this.resources.find((r) => r.id === 'FAC-MAINT' || r.name.toLowerCase().includes('maintenance')) || null;
    this.recordToolLog('FACILITIES', 'getMaintenanceTeam()', {}, team ? { id: team.id, name: team.name, status: team.status } : null, start, 'SUCCESS');
    return team;
  }

  public reportHazard(hazardType: string, location: string, severity: string): { hazardId: string; location: string; containmentTier: string } {
    const start = Date.now();
    const res = {
      hazardId: `HAZ-${Date.now()}`,
      hazardType,
      location,
      severity,
      containmentTier: severity === 'CRITICAL' ? 'TIER_1_ISOLATION' : 'TIER_2_MONITOR',
    };
    this.recordToolLog('FACILITIES', 'reportHazard()', { hazardType, location, severity }, res, start, 'SUCCESS', `Logged ${hazardType} hazard at ${location}`);
    return res;
  }

  public isolateArea(location: string, systems: string[]): { location: string; isolatedSystems: string[]; status: string } {
    const start = Date.now();
    const res = {
      location,
      isolatedSystems: systems,
      status: 'SYSTEMS_ISOLATED',
      timestamp: new Date().toISOString(),
    };
    this.recordToolLog('FACILITIES', 'isolateArea()', { location, systems }, res, start, 'SUCCESS', `Isolated utilities (${systems.join(', ')}) at ${location}`);
    return res;
  }

  // ==========================================
  // 5. COMMUNICATION AGENT TOOLS
  // ==========================================

  public generateEmergencyBriefing(incident: Partial<Incident>, assignedResources: string[], route: string[]): EmergencyBriefing {
    const start = Date.now();
    const title = incident.title || `${incident.type} Emergency at ${incident.location}`;
    const headline = `🚨 ${incident.severity || 'CRITICAL'} PRIORITY: ${incident.type} INCIDENT AT ${incident.location?.toUpperCase() || 'VFSTR CAMPUS'}`;
    const summary = incident.description || `Active ${incident.type} response ongoing at ${incident.location}.`;

    const briefing: EmergencyBriefing = {
      id: `briefing-${Date.now()}`,
      incidentId: incident.id || 'INC-1',
      title,
      headline,
      severity: incident.severity || 'CRITICAL',
      location: incident.location || 'Vignan U-Block',
      affectedCount: incident.affectedPeople || 2,
      summary,
      securityStatus: 'Perimeter lockdown enforced. Corridors cleared for emergency vehicles.',
      medicalStatus: 'Ambulance dispatched. Forward triage operational.',
      evacuationRoute: route.length > 0 ? route : ['Vignan U-Block', 'Main Road Junction', 'NTR-Vignan Library', 'Vignan Health Center'],
      assignedUnits: assignedResources,
      publicInstructions: [
        `EVACUATE immediately from ${incident.location || 'incident site'} using marked corridors.`,
        `DO NOT use elevators; proceed calmly via: ${(route.length > 0 ? route : ['Vignan U-Block', 'NTR-Vignan Library', 'Vignan Health Center']).join(' → ')}.`,
        `Assemble at designated safe shelter (Vignan University Auditorium / Lara Playground).`,
        `Keep all road lanes clear for emergency vehicle ingress.`,
      ],
      internalActions: [
        'Facilities: Isolate HVAC and gas distribution.',
        'Security: Maintain perimeter cordons and control gate entry.',
        'Medical: Trauma bay in Vignan Health Center prepped for casualty arrival.',
      ],
      generatedAt: new Date().toISOString(),
      audioScript: `CERA Emergency Briefing. Critical fire incident at Vignan U-Block. Two students require medical assistance. Security Team A, First Aid Team 1, Ambulance 2, and Fire Response Team are dispatched. Evacuate calmly via the safe designated route. This is a simulated campus emergency response.`,
    };

    this.recordToolLog(
      'COMMUNICATION',
      'generateEmergencyBriefing()',
      { incidentId: incident.id, assignedCount: assignedResources.length },
      { headline: briefing.headline, evacuationRoute: briefing.evacuationRoute.join(' → ') },
      start,
      'SUCCESS',
      'Generated multi-tier campus emergency briefing.'
    );

    return briefing;
  }

  public generateCampusAlert(incident: Partial<Incident>, safeRoutes: string[], publicInstructions: string[]): { alertId: string; channel: string; broadcastStatus: string } {
    const start = Date.now();
    const res = {
      alertId: `ALT-${Date.now()}`,
      channel: 'CAMPUS_SMS_AND_APP',
      recipientCount: 8500,
      broadcastStatus: 'DISPATCHED_TO_BROADCAST_GATEWAY',
      safeRoute: safeRoutes.join(' → '),
    };
    this.recordToolLog('COMMUNICATION', 'generateCampusAlert()', { incident: incident.title, recipientCount: 8500 }, res, start, 'SUCCESS', 'Broadcast alert pushed to 8,500 campus devices.');
    return res;
  }

  public generateSecurityMessage(incident: Partial<Incident>, restrictedZones: string[]): string {
    const start = Date.now();
    const msg = `[SECURITY DISPATCH] CODE RED: Establish lockdown on ${restrictedZones.join(', ')}. Keep transit lanes clear for Ambulance & Fire units.`;
    this.recordToolLog('COMMUNICATION', 'generateSecurityMessage()', { restrictedZones }, { msg }, start, 'SUCCESS');
    return msg;
  }

  public generateMedicalMessage(incident: Partial<Incident>, casualties: number, triageDestination: string): string {
    const start = Date.now();
    const msg = `[MED-COMMAND] Prepare triage for ${casualties} casualty(ies). Destination: ${triageDestination}. ALS Ambulance inbound.`;
    this.recordToolLog('COMMUNICATION', 'generateMedicalMessage()', { casualties, triageDestination }, { msg }, start, 'SUCCESS');
    return msg;
  }

  public logCommunication(channel: string, recipient: string, message: string): boolean {
    const start = Date.now();
    this.recordToolLog('COMMUNICATION', 'logCommunication()', { channel, recipient, messageLength: message.length }, { logged: true }, start, 'SUCCESS', `Logged ${channel} communication to ${recipient}`);
    return true;
  }

  // ==========================================
  // TWILIO OFFICIAL EMERGENCY COMMUNICATION TOOLS
  // ==========================================

  public getEmergencyContacts(): Array<{ id: string; role: string; name: string; phoneNumber: string; channel: string }> {
    const start = Date.now();
    const contacts = [
      { id: 'contact-sec', role: 'Campus Security Chief', name: 'Inspector V. Ramesh', phoneNumber: '+919848012345', channel: 'CALL_AND_SMS' },
      { id: 'contact-med', role: 'Chief Medical Officer', name: 'Dr. K. Swathi', phoneNumber: '+919848023456', channel: 'CALL_AND_SMS' },
      { id: 'contact-admin', role: 'Campus Registrar', name: 'Prof. M. Sitaramaraju', phoneNumber: '+919848034567', channel: 'SMS_ONLY' },
      { id: 'contact-trans', role: 'Transport Controller', name: 'Mr. B. Prasad', phoneNumber: '+919848045678', channel: 'CALL_AND_SMS' },
      { id: 'contact-fire', role: 'Fire Response Lead', name: 'Eng. D. Suresh', phoneNumber: '+919848056789', channel: 'CALL_AND_SMS' },
    ];
    this.recordToolLog(
      'COMMUNICATION',
      'getEmergencyContacts()',
      {},
      { count: contacts.length, contacts },
      start,
      'SUCCESS',
      `Retrieved ${contacts.length} verified emergency response contacts.`
    );
    return contacts;
  }

  public getCommunicationStatus(): { twilioConfigured: boolean; demoMode: boolean; activePhoneCalls: number; smsSentToday: number } {
    const start = Date.now();
    const status = {
      twilioConfigured: true,
      demoMode: true,
      activePhoneCalls: 0,
      smsSentToday: 6,
    };
    this.recordToolLog(
      'COMMUNICATION',
      'getCommunicationStatus()',
      {},
      status,
      start,
      'SUCCESS',
      'Communication layer operational (Twilio Demo/Live ready).'
    );
    return status;
  }

  public generateEmergencyCallBriefing(incident: Partial<Incident>, assignedResources: string[]): string {
    const start = Date.now();
    const location = incident.location || 'Vignan U-Block';
    const severity = incident.severity || 'CRITICAL';
    const casualties = incident.affectedPeople || 2;
    const units = assignedResources.length > 0 ? assignedResources.join(', ') : 'Security & Medical Units';

    const speech = `CERA emergency alert. A ${severity.toLowerCase()} ${incident.type?.toLowerCase() || 'emergency'} has been reported at ${location}. ${casualties > 0 ? `${casualties} student(s) require medical assistance.` : ''} ${units} have been assigned. Please respond to your designated sector immediately. This is a simulated campus emergency response.`;

    this.recordToolLog(
      'COMMUNICATION',
      'generateEmergencyCallBriefing()',
      { incidentId: incident.id, location, severity },
      { speechLength: speech.length, speechSummary: speech.slice(0, 80) + '...' },
      start,
      'SUCCESS',
      'Synthesized Twilio emergency phone call voice payload.'
    );
    return speech;
  }

  public generateEmergencySMS(incident: Partial<Incident>, safeRoute: string[]): string {
    const start = Date.now();
    const location = incident.location || 'Vignan U-Block';
    const severity = incident.severity || 'CRITICAL';
    const routeText = safeRoute.length > 0 ? safeRoute.join(' -> ') : 'Designated green corridor';

    const sms = `CERA EMERGENCY ALERT [VFSTR]\nIncident: ${severity} ${incident.type || 'EMERGENCY'} at ${location}.\nResponse: Medical & Security deployed.\nSafe Route: ${routeText}.\nKeep corridors clear. Follow responder directions.`;

    this.recordToolLog(
      'COMMUNICATION',
      'generateEmergencySMS()',
      { incidentId: incident.id, location },
      { smsLength: sms.length, smsPreview: sms.replace(/\n/g, ' | ') },
      start,
      'SUCCESS',
      'Generated standardized Twilio emergency SMS message.'
    );
    return sms;
  }

  public makeEmergencyCall(recipient: string, briefingText: string, incidentId?: string): { success: boolean; channel: 'call'; status: string; callSid: string; isSimulated: boolean } {
    const start = Date.now();
    const callSid = `CA_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const result = {
      success: true,
      channel: 'call' as const,
      status: 'initiated',
      callSid,
      isSimulated: true,
      recipient,
      messagePreview: briefingText.slice(0, 60) + '...',
    };
    this.recordToolLog(
      'COMMUNICATION',
      'makeEmergencyCall()',
      { recipient, incidentId, briefingLength: briefingText.length },
      result,
      start,
      'SUCCESS',
      `Twilio call initiated to ${recipient} (SID: ${callSid})`
    );
    return result;
  }

  public sendEmergencySMS(recipient: string, message: string, incidentId?: string): { success: boolean; channel: 'sms'; status: string; messageSid: string; isSimulated: boolean } {
    const start = Date.now();
    const messageSid = `SM_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const result = {
      success: true,
      channel: 'sms' as const,
      status: 'sent',
      messageSid,
      isSimulated: true,
      recipient,
    };
    this.recordToolLog(
      'COMMUNICATION',
      'sendEmergencySMS()',
      { recipient, incidentId, messageLength: message.length },
      result,
      start,
      'SUCCESS',
      `Twilio SMS dispatched to ${recipient} (SID: ${messageSid})`
    );
    return result;
  }

  public getTwilioCallStatus(callSid: string): { callSid: string; status: string; durationSec: number } {
    const start = Date.now();
    const res = { callSid, status: 'completed', durationSec: 28 };
    this.recordToolLog('COMMUNICATION', 'getTwilioCallStatus()', { callSid }, res, start, 'SUCCESS');
    return res;
  }

  public getTwilioMessageStatus(messageSid: string): { messageSid: string; status: string } {
    const start = Date.now();
    const res = { messageSid, status: 'delivered' };
    this.recordToolLog('COMMUNICATION', 'getTwilioMessageStatus()', { messageSid }, res, start, 'SUCCESS');
    return res;
  }

  // ==========================================
  // HELPER METHODS
  // ==========================================
  private findClosestNode(locationName: string): MapNode | null {
    if (!locationName) return this.nodes[0] || null;
    const lower = locationName.toLowerCase();
    return (
      this.nodes.find(
        (n) =>
          n.id.toLowerCase() === lower ||
          n.name.toLowerCase() === lower ||
          n.name.toLowerCase().includes(lower) ||
          lower.includes(n.id.toLowerCase())
      ) || this.nodes[0] || null
    );
  }
}
