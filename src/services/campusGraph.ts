import { MapNode, MapEdge, CalculatedRoute } from '../types/emergency';

export const VFSTR_CAMPUS_NODES: MapNode[] = [
  {
    id: 'Vignan U-Block',
    name: 'Vignan U-Block (Main Academic)',
    type: 'ACADEMIC',
    coordinates: { x: 28, y: 54 },
    isBlocked: false,
    zone: 'Zone West',
    description: 'Flagship academic building, engineering classrooms, dean offices, computer labs',
  },
  {
    id: 'Main Road Junction',
    name: 'Main Road Junction',
    type: 'JUNCTION',
    coordinates: { x: 48, y: 56 },
    isBlocked: false,
    zone: 'Zone Central',
    description: 'Central campus arterial crossroads connecting U-Block, Library, and Auditorium',
  },
  {
    id: 'NTR-Vignan Library',
    name: 'NTR-Vignan Library',
    type: 'FACILITY',
    coordinates: { x: 48, y: 34 },
    isBlocked: false,
    zone: 'Zone North',
    description: 'Central multi-story library, digital media lab, study halls',
  },
  {
    id: 'Vignan Health Center',
    name: 'Vignan Health Center',
    type: 'MEDICAL',
    coordinates: { x: 80, y: 34 },
    isBlocked: false,
    zone: 'Zone North-East',
    description: '24/7 Campus Hospital, trauma resuscitation suites, ambulance fleet depot',
  },
  {
    id: 'Visvesvaraya Block',
    name: 'Visvesvaraya Block (Labs & IT)',
    type: 'ACADEMIC',
    coordinates: { x: 64, y: 46 },
    isBlocked: false,
    zone: 'Zone East',
    description: 'Advanced laboratories, robotics division, data center hub',
  },
  {
    id: 'Vignan University Auditorium',
    name: 'Vignan Auditorium (Designated Shelter)',
    type: 'SHELTER',
    coordinates: { x: 74, y: 68 },
    isBlocked: false,
    zone: 'Zone South-East',
    description: 'Reinforced 1500-seat auditorium, indoor emergency disaster refuge, backup power',
  },
  {
    id: 'Vignan\'s Lara Playground',
    name: 'Vignan\'s Lara Playground (Open Evac)',
    type: 'SHELTER',
    coordinates: { x: 50, y: 78 },
    isBlocked: false,
    zone: 'Zone South',
    description: 'Expansive open ground, helicopter medevac landing zone, mass assembly staging',
  },
  {
    id: 'Vignan\'s Lara Library',
    name: 'Vignan\'s Lara Library & Block',
    type: 'ACADEMIC',
    coordinates: { x: 30, y: 76 },
    isBlocked: false,
    zone: 'Zone South-West',
    description: 'Lara engineering classrooms, departmental library, workshop wing',
  },
  {
    id: 'Vignan Pond',
    name: 'Vignan Pond (Water Reservoir)',
    type: 'HAZARD',
    coordinates: { x: 22, y: 24 },
    isBlocked: false,
    zone: 'Zone North-West',
    description: 'Campus ecological lake and stormwater detention basin',
  },
  {
    id: 'RTC Bus Stop',
    name: 'RTC Bus Stop / Main Gate',
    type: 'GATE',
    coordinates: { x: 16, y: 88 },
    isBlocked: false,
    zone: 'Zone South-West',
    description: 'State Highway 261 primary campus gateway and public transit terminus',
  },
  {
    id: 'Gate 2',
    name: 'Gate 2 (West Gate)',
    type: 'GATE',
    coordinates: { x: 14, y: 38 },
    isBlocked: false,
    zone: 'Zone West',
    description: 'West perimeter gate providing access to Vadlamudi secondary arterial',
  },
  {
    id: 'Gate 4',
    name: 'Gate 4 (East Emergency Gate)',
    type: 'GATE',
    coordinates: { x: 92, y: 50 },
    isBlocked: false,
    zone: 'Zone East',
    description: 'Heavy vehicle egress and external municipal emergency services gateway',
  },
  {
    id: 'State Highway 261',
    name: 'State Highway 261 Corridor',
    type: 'JUNCTION',
    coordinates: { x: 10, y: 60 },
    isBlocked: false,
    zone: 'Perimeter Highway',
    description: 'Connecting highway between Guntur and Tenali',
  },
];

export const VFSTR_CAMPUS_EDGES: MapEdge[] = [
  // Primary Academic Corridors
  { from: 'Vignan U-Block', to: 'Main Road Junction', distanceMeters: 180, isBlocked: false },
  { from: 'Vignan U-Block', to: 'Gate 2', distanceMeters: 150, isBlocked: false },
  { from: 'Vignan U-Block', to: 'Vignan Pond', distanceMeters: 210, isBlocked: false },
  { from: 'Vignan U-Block', to: 'Vignan\'s Lara Library', distanceMeters: 170, isBlocked: false },

  // Main Road Junction Crossroads
  { from: 'Main Road Junction', to: 'NTR-Vignan Library', distanceMeters: 160, isBlocked: false },
  { from: 'Main Road Junction', to: 'Visvesvaraya Block', distanceMeters: 140, isBlocked: false },
  { from: 'Main Road Junction', to: 'Vignan\'s Lara Playground', distanceMeters: 190, isBlocked: false },
  { from: 'Main Road Junction', to: 'Vignan University Auditorium', distanceMeters: 220, isBlocked: false },

  // North Sector (Library to Health Center)
  { from: 'NTR-Vignan Library', to: 'Vignan Health Center', distanceMeters: 240, isBlocked: false },
  { from: 'NTR-Vignan Library', to: 'Vignan Pond', distanceMeters: 200, isBlocked: false },
  { from: 'NTR-Vignan Library', to: 'Visvesvaraya Block', distanceMeters: 150, isBlocked: false },

  // East Sector (Health Center, Auditorium, Gate 4)
  { from: 'Vignan Health Center', to: 'Gate 4', distanceMeters: 160, isBlocked: false },
  { from: 'Vignan Health Center', to: 'Visvesvaraya Block', distanceMeters: 180, isBlocked: false },
  { from: 'Visvesvaraya Block', to: 'Vignan University Auditorium', distanceMeters: 170, isBlocked: false },
  { from: 'Visvesvaraya Block', to: 'Gate 4', distanceMeters: 210, isBlocked: false },
  { from: 'Vignan University Auditorium', to: 'Gate 4', distanceMeters: 190, isBlocked: false },
  { from: 'Vignan University Auditorium', to: 'Vignan\'s Lara Playground', distanceMeters: 160, isBlocked: false },

  // South Sector (Lara Ground, Lara Library, RTC Stop, State Highway)
  { from: 'Vignan\'s Lara Playground', to: 'Vignan\'s Lara Library', distanceMeters: 160, isBlocked: false },
  { from: 'Vignan\'s Lara Library', to: 'RTC Bus Stop', distanceMeters: 140, isBlocked: false },
  { from: 'RTC Bus Stop', to: 'State Highway 261', distanceMeters: 130, isBlocked: false },
  { from: 'Gate 2', to: 'State Highway 261', distanceMeters: 150, isBlocked: false },
  { from: 'Vignan Pond', to: 'Gate 2', distanceMeters: 140, isBlocked: false },
];

export class VFSTRRouteEngine {
  private nodes: Map<string, MapNode> = new Map();
  private edges: MapEdge[] = [];

  constructor(nodes: MapNode[] = VFSTR_CAMPUS_NODES, edges: MapEdge[] = VFSTR_CAMPUS_EDGES) {
    this.updateGraph(nodes, edges);
  }

  public updateGraph(nodes: MapNode[], edges: MapEdge[]) {
    this.nodes.clear();
    nodes.forEach((n) => this.nodes.set(n.id, { ...n }));
    this.edges = edges.map((e) => ({ ...e }));
  }

  public getNode(id: string): MapNode | undefined {
    return this.nodes.get(id);
  }

  public getAllNodes(): MapNode[] {
    return Array.from(this.nodes.values());
  }

  public getAllEdges(): MapEdge[] {
    return [...this.edges];
  }

  public blockNode(nodeId: string, reason: string): boolean {
    const node = this.nodes.get(nodeId);
    if (node) {
      node.isBlocked = true;
      node.blockReason = reason;
      return true;
    }
    return false;
  }

  public unblockNode(nodeId: string): boolean {
    const node = this.nodes.get(nodeId);
    if (node) {
      node.isBlocked = false;
      node.blockReason = undefined;
      return true;
    }
    return false;
  }

  public calculateShortestSafePath(
    fromId: string,
    toId: string,
    additionalBlocked: string[] = []
  ): CalculatedRoute | null {
    const startNode = this.resolveNode(fromId);
    const endNode = this.resolveNode(toId);

    if (!startNode || !endNode) return null;

    const blockedSet = new Set([
      ...Array.from(this.nodes.values()).filter((n) => n.isBlocked).map((n) => n.id),
      ...additionalBlocked,
    ]);

    const distances: Map<string, number> = new Map();
    const previous: Map<string, string | null> = new Map();
    const unvisited: Set<string> = new Set();

    this.nodes.forEach((_, id) => {
      distances.set(id, Infinity);
      previous.set(id, null);
      if (!blockedSet.has(id) || id === startNode.id) {
        unvisited.add(id);
      }
    });

    distances.set(startNode.id, 0);

    while (unvisited.size > 0) {
      let current: string | null = null;
      let minDistance = Infinity;

      unvisited.forEach((id) => {
        const d = distances.get(id) ?? Infinity;
        if (d < minDistance) {
          minDistance = d;
          current = id;
        }
      });

      if (!current || minDistance === Infinity || current === endNode.id) {
        break;
      }

      unvisited.delete(current);

      const neighbors = this.edges.filter(
        (e) => (e.from === current || e.to === current) && !e.isBlocked
      );

      for (const edge of neighbors) {
        const neighborId = edge.from === current ? edge.to : edge.from;
        if (!unvisited.has(neighborId)) continue;

        const altDist = (distances.get(current) || 0) + edge.distanceMeters;
        if (altDist < (distances.get(neighborId) ?? Infinity)) {
          distances.set(neighborId, altDist);
          previous.set(neighborId, current);
        }
      }
    }

    const path: string[] = [];
    let curr: string | null = endNode.id;
    while (curr) {
      path.unshift(curr);
      curr = previous.get(curr) || null;
    }

    if (path.length <= 1 && startNode.id !== endNode.id) {
      return null;
    }

    const totalDistanceMeters = distances.get(endNode.id) || 450;
    const estimatedMinutes = Math.max(1, Math.round((totalDistanceMeters / 1000) * 12));
    const waypoints = path.map((pId) => {
      const node = this.nodes.get(pId);
      return {
        id: pId,
        name: node?.name || pId,
        x: node?.coordinates.x || 50,
        y: node?.coordinates.y || 50,
      };
    });

    return {
      path,
      totalDistanceMeters,
      estimatedMinutes,
      isClear: true,
      avoidedNodes: Array.from(blockedSet),
      waypoints,
    };
  }

  public recommendEvacuationRoute(originId: string): {
    primaryRoute: CalculatedRoute | null;
    alternativeRoute: CalculatedRoute | null;
    destinationName: string;
  } {
    // Determine priority safe destinations (Vignan Health Center or Auditorium or Gate 4)
    const targets = ['Vignan Health Center', 'Vignan University Auditorium', 'Gate 4', 'Vignan\'s Lara Playground'];

    let primaryRoute: CalculatedRoute | null = null;
    let selectedDest = 'Vignan Health Center';

    for (const target of targets) {
      const route = this.calculateShortestSafePath(originId, target);
      if (route && (!primaryRoute || route.totalDistanceMeters < primaryRoute.totalDistanceMeters)) {
        primaryRoute = route;
        selectedDest = target;
      }
    }

    let alternativeRoute: CalculatedRoute | null = null;
    if (primaryRoute && primaryRoute.path.length > 2) {
      // Calculate alternative by avoiding the first intermediate node
      const firstMidNode = primaryRoute.path[1];
      alternativeRoute = this.calculateShortestSafePath(originId, selectedDest, [firstMidNode]);
      if (!alternativeRoute) {
        // Fallback target
        const secondaryDest = selectedDest === 'Vignan Health Center' ? 'Vignan University Auditorium' : 'Gate 4';
        alternativeRoute = this.calculateShortestSafePath(originId, secondaryDest);
      }
    }

    return {
      primaryRoute,
      alternativeRoute,
      destinationName: selectedDest,
    };
  }

  private resolveNode(query: string): MapNode | undefined {
    const q = (query || '').toLowerCase().trim();
    return (
      this.nodes.get(query) ||
      Array.from(this.nodes.values()).find(
        (n) =>
          n.id.toLowerCase() === q ||
          n.name.toLowerCase() === q ||
          n.name.toLowerCase().includes(q) ||
          q.includes(n.id.toLowerCase())
      )
    );
  }
}
