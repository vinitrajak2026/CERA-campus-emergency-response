import { Incident, AgentAssessment, CalculatedRoute } from '../types/emergency';
import { VFSTRResourceManager } from './resourceManager';
import { VFSTRRouteEngine } from './campusGraph';
import { AgentToolRegistry } from '../tools';
import { SecurityAgent } from '../agents/securityAgent';
import { MedicalAgent } from '../agents/medicalAgent';
import { TransportAgent } from '../agents/transportAgent';
import { FacilitiesAgent } from '../agents/facilitiesAgent';
import { CommunicationAgent } from '../agents/communicationAgent';

export class SpecializedAgentEngine {
  private resourceManager: VFSTRResourceManager;
  private routeEngine: VFSTRRouteEngine;
  private toolRegistry: AgentToolRegistry;
  private securityAgent: SecurityAgent;
  private medicalAgent: MedicalAgent;
  private transportAgent: TransportAgent;
  private facilitiesAgent: FacilitiesAgent;
  private communicationAgent: CommunicationAgent;

  constructor(
    resourceManager: VFSTRResourceManager,
    routeEngine: VFSTRRouteEngine,
    toolRegistry: AgentToolRegistry
  ) {
    this.resourceManager = resourceManager;
    this.routeEngine = routeEngine;
    this.toolRegistry = toolRegistry;
    this.securityAgent = new SecurityAgent(toolRegistry);
    this.medicalAgent = new MedicalAgent(toolRegistry);
    this.transportAgent = new TransportAgent(toolRegistry);
    this.facilitiesAgent = new FacilitiesAgent(toolRegistry);
    this.communicationAgent = new CommunicationAgent(toolRegistry);
  }

  public async evaluateSecurity(incident: Partial<Incident>): Promise<AgentAssessment> {
    return this.securityAgent.evaluate(incident);
  }

  public async evaluateMedical(incident: Partial<Incident>): Promise<AgentAssessment> {
    return this.medicalAgent.evaluate(incident);
  }

  public async evaluateTransport(incident: Partial<Incident>, avoidNodes: string[] = []): Promise<{ assessment: AgentAssessment; primaryRoute: CalculatedRoute | null; alternativeRoute: CalculatedRoute | null }> {
    return this.transportAgent.evaluate(incident, avoidNodes);
  }

  public async evaluateFacilities(incident: Partial<Incident>): Promise<AgentAssessment> {
    return this.facilitiesAgent.evaluate(incident);
  }

  public async evaluateCommunication(incident: Partial<Incident>, assignedResources: string[], route: string[]): Promise<AgentAssessment> {
    const { assessment } = await this.communicationAgent.evaluate(incident, assignedResources, route);
    return assessment;
  }
}
