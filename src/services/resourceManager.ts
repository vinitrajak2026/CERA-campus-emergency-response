import { CampusResource, ResourceType, ResourceStatus } from '../types/emergency';

export const VFSTR_RESOURCES: CampusResource[] = [
  // SECURITY
  {
    id: 'SEC-A',
    name: 'Security Team A',
    type: 'SECURITY',
    location: 'Main Road Junction Post',
    status: 'AVAILABLE',
    capabilities: ['Perimeter Lockdown', 'Crowd Control', 'Active Patrol', 'CCTV Coordination'],
    contactChannel: 'SEC-FREQ-1',
    coordinates: { x: 48, y: 56 },
  },
  {
    id: 'SEC-B',
    name: 'Security Team B',
    type: 'SECURITY',
    location: 'Vignan U-Block Security Desk',
    status: 'AVAILABLE',
    capabilities: ['Building Evacuation', 'Access Control', 'Corridor Clearance'],
    contactChannel: 'SEC-FREQ-2',
    coordinates: { x: 28, y: 54 },
  },
  {
    id: 'SEC-C',
    name: 'Security Team C',
    type: 'SECURITY',
    location: 'RTC Bus Stop / Main Gate',
    status: 'AVAILABLE',
    capabilities: ['Traffic Marshalling', 'Gate Control', 'Emergency Vehicle Escort'],
    contactChannel: 'SEC-FREQ-3',
    coordinates: { x: 16, y: 88 },
  },

  // MEDICAL
  {
    id: 'AMB-1',
    name: 'Ambulance 1',
    type: 'MEDICAL',
    location: 'Vignan Health Center Bay 1',
    status: 'AVAILABLE',
    capabilities: ['Advanced Life Support (ALS)', 'Ventilator', 'Defibrillator', 'Paramedic Unit'],
    contactChannel: 'MED-ALS-DISPATCH',
    coordinates: { x: 80, y: 34 },
  },
  {
    id: 'AMB-2',
    name: 'Ambulance 2',
    type: 'MEDICAL',
    location: 'Vignan Health Center Bay 2',
    status: 'AVAILABLE',
    capabilities: ['Basic Life Support (BLS)', 'Trauma Kit', 'Burn Dressing Kits', 'Spinal Immobilization'],
    contactChannel: 'MED-BLS-DISPATCH',
    coordinates: { x: 80, y: 34 },
  },
  {
    id: 'FA-1',
    name: 'First Aid Team 1',
    type: 'MEDICAL',
    location: 'Vignan Health Center Triage',
    status: 'AVAILABLE',
    capabilities: ['Triage Level 1', 'Burn Care', 'CPR Certified', 'Rapid Hemorrhage Control'],
    contactChannel: 'FA-RADIO-1',
    coordinates: { x: 80, y: 34 },
  },
  {
    id: 'FA-2',
    name: 'First Aid Team 2',
    type: 'MEDICAL',
    location: 'NTR-Vignan Library Outpost',
    status: 'AVAILABLE',
    capabilities: ['Triage Level 2', 'Splinting', 'Stretcher Evacuation', 'Minor Wound Care'],
    contactChannel: 'FA-RADIO-2',
    coordinates: { x: 48, y: 34 },
  },

  // TRANSPORT
  {
    id: 'VEH-1',
    name: 'Campus Vehicle 1 (EV Transit)',
    type: 'TRANSPORT',
    location: 'Main Road Junction Depot',
    status: 'AVAILABLE',
    capabilities: ['8-Passenger Rapid Electric Transit', 'Personnel Evacuation'],
    contactChannel: 'TRANS-FLEET-1',
    coordinates: { x: 48, y: 56 },
  },
  {
    id: 'VEH-2',
    name: 'Campus Vehicle 2 (Utility Transport)',
    type: 'TRANSPORT',
    location: 'Visvesvaraya Block Staging',
    status: 'AVAILABLE',
    capabilities: ['Barrier Deployment', 'Emergency Logistics', 'Heavy Hauling'],
    contactChannel: 'TRANS-FLEET-2',
    coordinates: { x: 64, y: 46 },
  },
  {
    id: 'VEH-3',
    name: 'Campus Vehicle 3 (Patrol Buggy)',
    type: 'TRANSPORT',
    location: 'Vignan\'s Lara Playground',
    status: 'AVAILABLE',
    capabilities: ['Off-Road Transport', 'Stretcher Capable', 'Rapid Courier'],
    contactChannel: 'TRANS-FLEET-3',
    coordinates: { x: 50, y: 78 },
  },

  // FACILITIES
  {
    id: 'FAC-FIRE',
    name: 'Fire Response Team',
    type: 'FACILITIES',
    location: 'Vignan U-Block Substation',
    status: 'AVAILABLE',
    capabilities: ['Class A/B/C Extinguishers', 'Hydrant Pressure Control', 'Hazmat Thermal PPE', 'Smoke Scrubbers'],
    contactChannel: 'FAC-FIRE-HOTLINE',
    coordinates: { x: 28, y: 54 },
  },
  {
    id: 'FAC-MAINT',
    name: 'Maintenance Team',
    type: 'FACILITIES',
    location: 'Vignan Auditorium Utility Hub',
    status: 'AVAILABLE',
    capabilities: ['HVAC Shutdown', 'Electrical Substation Isolation', 'Gas Valve Shutoff', 'Debris Clearing'],
    contactChannel: 'FAC-MAINT-OPS',
    coordinates: { x: 74, y: 68 },
  },

  // SHELTERS
  {
    id: 'SHELTER-AUD',
    name: 'Auditorium Shelter',
    type: 'SHELTER',
    location: 'Vignan University Auditorium',
    status: 'AVAILABLE',
    capabilities: ['Indoor Seismic Haven', 'Air Filtration', 'Capacity 800', 'Backup Power'],
    capacity: 800,
    currentLoad: 0,
    contactChannel: 'SHELTER-AUD-OPS',
    coordinates: { x: 74, y: 68 },
  },
  {
    id: 'SHELTER-GROUND',
    name: 'Main Ground Shelter',
    type: 'SHELTER',
    location: 'Vignan\'s Lara Playground',
    status: 'AVAILABLE',
    capabilities: ['Open Air Assembly', 'Helipad Zone', 'Capacity 2500', 'Triage Station'],
    capacity: 2500,
    currentLoad: 0,
    contactChannel: 'SHELTER-LARA-GROUND',
    coordinates: { x: 50, y: 78 },
  },
];

export class VFSTRResourceManager {
  private resources: Map<string, CampusResource> = new Map();

  constructor(initial: CampusResource[] = VFSTR_RESOURCES) {
    this.reset(initial);
  }

  public reset(initial: CampusResource[] = VFSTR_RESOURCES) {
    this.resources.clear();
    initial.forEach((r) => this.resources.set(r.id, { ...r }));
  }

  public getAll(): CampusResource[] {
    return Array.from(this.resources.values());
  }

  public getById(id: string): CampusResource | undefined {
    return this.resources.get(id);
  }

  public getAvailableByType(type: ResourceType): CampusResource[] {
    return this.getAll().filter((r) => r.type === type && r.status === 'AVAILABLE');
  }

  public updateStatus(id: string, status: ResourceStatus, assignedIncidentId?: string): boolean {
    const res = this.resources.get(id);
    if (!res) return false;
    res.status = status;
    res.assignedIncidentId = assignedIncidentId;
    return true;
  }

  public assignMultiple(resourceIds: string[], incidentId: string): string[] {
    const assigned: string[] = [];
    for (const id of resourceIds) {
      const res = this.resources.get(id);
      if (res && res.status === 'AVAILABLE') {
        res.status = 'ASSIGNED';
        res.assignedIncidentId = incidentId;
        assigned.push(id);
      }
    }
    return assigned;
  }

  public releaseForIncident(incidentId: string): void {
    this.resources.forEach((res) => {
      if (res.assignedIncidentId === incidentId) {
        res.status = 'AVAILABLE';
        res.assignedIncidentId = undefined;
      }
    });
  }

  public getAvailableCount(type?: ResourceType): number {
    if (type) {
      return this.getAvailableByType(type).length;
    }
    return this.getAll().filter((r) => r.status === 'AVAILABLE').length;
  }
}
