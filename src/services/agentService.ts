/**
 * CERA Agent Service
 * Connects natural language voice commands directly to CERA Multi-Agent Core,
 * Tools, Orchestration, and Dynamic Re-planning.
 */

import { Incident, SharedCampusState, CalculatedRoute } from '../types/emergency';

export interface VoiceCommandIntent {
  action:
    | 'REPORT_INCIDENT'
    | 'START_RESPONSE'
    | 'SHOW_INCIDENTS'
    | 'CHECK_RESOURCE'
    | 'CHECK_ROUTE'
    | 'BLOCK_LOCATION'
    | 'REPLAN_ROUTE'
    | 'READ_BRIEFING'
    | 'RESOLVE_INCIDENT'
    | 'STOP_VOICE'
    | 'START_DEMO'
    | 'GENERAL_QUERY';
  targetLocation?: string;
  targetResource?: string;
  severity?: Incident['severity'];
  incidentType?: Incident['type'];
  description?: string;
  spokenResponse: string;
}

export class AgentService {
  /**
   * Parse voice input and identify intent & parameter extraction using server-side Gemini
   */
  public async parseVoiceCommand(
    command: string,
    campusState?: Partial<SharedCampusState>
  ): Promise<VoiceCommandIntent> {
    try {
      const res = await fetch('/api/gemini/voice-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, campusState }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.action) {
          return data as VoiceCommandIntent;
        }
      }
    } catch (e) {
      console.warn('Voice command server parser fallback:', e);
    }

    // Heuristic fallback parser
    return this.fallbackParseVoiceCommand(command);
  }

  private fallbackParseVoiceCommand(command: string): VoiceCommandIntent {
    const lower = command.toLowerCase().trim();

    // 1. Stop / Cancel
    if (lower === 'stop' || lower === 'cancel' || lower.includes('stop listening') || lower.includes('quiet')) {
      return {
        action: 'STOP_VOICE',
        spokenResponse: 'Understood. Voice standby active.',
      };
    }

    // 2. Demo / Start Emergency
    if (
      lower.includes('start emergency response') ||
      lower.includes('start demo') ||
      lower.includes('run demo') ||
      lower.includes('voice demo')
    ) {
      return {
        action: 'START_DEMO',
        spokenResponse:
          'Starting simulated emergency response workflow. Coordinating all campus agents now.',
      };
    }

    // 3. Block location / corridor
    if (lower.includes('block') || lower.includes('road closed') || lower.includes('bandh hai')) {
      let loc = 'Vignan U-Block';
      if (lower.includes('gate 2') || lower.includes('gate two')) loc = 'Gate 2';
      else if (lower.includes('gate 4') || lower.includes('gate four')) loc = 'Gate 4';
      else if (lower.includes('library')) loc = 'NTR-Vignan Library';
      else if (lower.includes('auditorium')) loc = 'Vignan University Auditorium';
      else if (lower.includes('ground') || lower.includes('lara playground')) loc = "Vignan's Lara Playground";
      else if (lower.includes('main road') || lower.includes('junction')) loc = 'Main Road Junction';

      return {
        action: 'BLOCK_LOCATION',
        targetLocation: loc,
        spokenResponse: `Understood. I have marked ${loc} as blocked and am recalculating safe emergency evacuation routes now.`,
      };
    }

    // 4. Recalculate route
    if (
      lower.includes('recalculate') ||
      lower.includes('replan') ||
      lower.includes('reroute') ||
      lower.includes('find new route') ||
      lower.includes('alternative route')
    ) {
      return {
        action: 'REPLAN_ROUTE',
        spokenResponse:
          'Recalculating safe alternative corridor avoiding all hazard zones using the campus graph.',
      };
    }

    // 5. Check route safety
    if (lower.includes('route safe') || lower.includes('is the route') || lower.includes('rasta safe')) {
      return {
        action: 'CHECK_ROUTE',
        spokenResponse:
          'I am inspecting the designated evacuation path. Primary route from U-Block to Lara Playground is currently active.',
      };
    }

    // 6. Where is the ambulance / resources
    if (
      lower.includes('ambulance') ||
      lower.includes('where is the ambulance') ||
      lower.includes('medical team') ||
      lower.includes('security guard') ||
      lower.includes('fire tender')
    ) {
      return {
        action: 'CHECK_RESOURCE',
        targetResource: lower.includes('ambulance') ? 'Ambulance Unit A-1' : 'Campus Resources',
        spokenResponse:
          'Ambulance Unit A-1 is staged at Vignan Health Center, standing by with basic life support gear.',
      };
    }

    // 7. Read emergency briefing
    if (lower.includes('briefing') || lower.includes('read the briefing') || lower.includes('summary')) {
      return {
        action: 'READ_BRIEFING',
        spokenResponse:
          'Preparing the latest emergency operational briefing for campus command.',
      };
    }

    // 8. Resolve incident
    if (lower.includes('resolve') || lower.includes('incident resolved') || lower.includes('all clear')) {
      return {
        action: 'RESOLVE_INCIDENT',
        spokenResponse:
          'The incident is marked resolved. Releasing assigned units and updating campus safety status.',
      };
    }

    // 9. Show active incidents
    if (lower.includes('show active incidents') || lower.includes('active incidents') || lower.includes('list incidents')) {
      return {
        action: 'SHOW_INCIDENTS',
        spokenResponse: 'Displaying all currently active campus incident records.',
      };
    }

    // 10. Default: Emergency incident report in English / Hindi / Hinglish
    return {
      action: 'REPORT_INCIDENT',
      description: command,
      spokenResponse:
        'Understood. I have detected an emergency situation and am coordinating the campus response now.',
    };
  }
}

export const agentService = new AgentService();
