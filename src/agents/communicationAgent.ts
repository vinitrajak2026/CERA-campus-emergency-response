import { Incident, AgentAssessment, EmergencyBriefing } from '../types/emergency';
import { AgentToolRegistry } from '../tools';

export class CommunicationAgent {
  private toolRegistry: AgentToolRegistry;

  constructor(toolRegistry: AgentToolRegistry) {
    this.toolRegistry = toolRegistry;
  }

  public async evaluate(
    incident: Partial<Incident>,
    assignedResourceNames: string[],
    routePath: string[],
    isReplan = false,
    delegatedTask?: string
  ): Promise<{ assessment: AgentAssessment; briefing: EmergencyBriefing }> {
    const findings: string[] = [];
    const recommendedActions: string[] = [];
    const toolsExecuted: string[] = [];

    // 1. Tool Call: generateEmergencyBriefing()
    toolsExecuted.push('generateEmergencyBriefing()');
    const briefing = this.toolRegistry.generateEmergencyBriefing(incident, assignedResourceNames, routePath);

    // 2. Tool Call: getEmergencyContacts()
    toolsExecuted.push('getEmergencyContacts()');
    const emergencyContacts = this.toolRegistry.getEmergencyContacts();

    // 3. Tool Call: getCommunicationStatus()
    toolsExecuted.push('getCommunicationStatus()');
    const commStatus = this.toolRegistry.getCommunicationStatus();

    // 4. Tool Call: generateEmergencyCallBriefing()
    toolsExecuted.push('generateEmergencyCallBriefing()');
    const callBriefing = this.toolRegistry.generateEmergencyCallBriefing(incident, assignedResourceNames);

    // 5. Tool Call: generateEmergencySMS()
    toolsExecuted.push('generateEmergencySMS()');
    const smsMessage = this.toolRegistry.generateEmergencySMS(incident, routePath);

    if (isReplan) {
      briefing.headline = `⚠ DYNAMIC RE-PLAN: ALTERNATIVE CORRIDOR ACTIVATED FOR ${incident.location?.toUpperCase()}`;
      briefing.summary = `Initial transit route was obstructed. Transport Agent calculated an alternative route: ${routePath.join(' → ')}.`;
      briefing.audioScript = `CERA Updated Briefing. The original route was obstructed. An alternative safe route via ${routePath.join(' to ')} has been activated. Emergency responders are en route. This is a simulated campus emergency response.`;
    }

    findings.push(`Emergency Broadcast Protocol: Multi-tier alert prepared for 8,500 campus endpoints.`);
    findings.push(`Twilio Telephony Dispatch: Outbound voice briefing & SMS alerts pre-staged for ${emergencyContacts.length} primary response contacts.`);
    findings.push(`Evacuation Corridor Broadcast: ${routePath.join(' → ')}.`);

    // 6. Tool Call: generateCampusAlert()
    toolsExecuted.push('generateCampusAlert()');
    this.toolRegistry.generateCampusAlert(incident, routePath, briefing.publicInstructions);
    recommendedActions.push('Request Human Operator Approval for Twilio Emergency Call & SMS Broadcast.');
    recommendedActions.push('Dispatch Twilio Emergency Call to Campus Security (+919848012345) & Medical CMO (+919848023456).');
    recommendedActions.push('Transmit Twilio SMS Alert to All-Hands Emergency Responder Registry.');

    // 7. Tool Call: generateSecurityMessage() & generateMedicalMessage()
    toolsExecuted.push('generateSecurityMessage()');
    this.toolRegistry.generateSecurityMessage(incident, [incident.location || 'Vignan U-Block']);

    toolsExecuted.push('generateMedicalMessage()');
    this.toolRegistry.generateMedicalMessage(incident, incident.affectedPeople || 2, 'Vignan Health Center');

    // 8. Tool Call: logCommunication()
    toolsExecuted.push('logCommunication()');
    this.toolRegistry.logCommunication('TWILIO_DISPATCH_GATEWAY', 'EMERGENCY_REGISTRY', briefing.headline);
    recommendedActions.push('Trigger automated PA voice alert across Zone West & Zone North.');
    recommendedActions.push('Publish live situation report to University Administration Dashboard.');

    const assessment: AgentAssessment = {
      agentType: 'COMMUNICATION',
      agentName: 'Communication Agent (Broadcaster-1)',
      status: 'ACTION_REQUIRED',
      confidenceScore: 0.99,
      findings,
      recommendedResourceIds: [],
      recommendedActions,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      toolsExecuted,
      details: {
        briefingId: briefing.id,
        channels: ['TWILIO_VOICE', 'TWILIO_SMS', 'CAMPUS_PA_AUDIO', 'MOBILE_APP_PUSH'],
        isReplanAlert: isReplan,
        delegatedTask: delegatedTask || 'Draft and coordinate Twilio calls, SMS alerts, and public warnings',
        twilioPreview: {
          callScript: callBriefing,
          smsBody: smsMessage,
          contactsCount: emergencyContacts.length,
          approvalRequired: true,
        },
      },
    };

    return { assessment, briefing };
  }
}
