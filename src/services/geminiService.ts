import { Incident } from '../types/emergency';

export class GeminiService {
  public async analyzeEmergencyReport(
    text?: string,
    imageBase64?: string
  ): Promise<Partial<Incident>> {
    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, image: imageBase64 }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      return {
        type: data.type || 'FIRE',
        title: data.title || 'Campus Emergency Incident',
        location: data.location || 'Vignan U-Block',
        severity: data.severity || 'CRITICAL',
        severityReason: data.severityReason || 'AI Multimodal Assessment',
        description: data.description || 'Emergency reported via CERA Command Portal.',
        affectedPeople: data.affectedPeople ?? 2,
        medicalAssistanceRequired: data.medicalAssistanceRequired ?? true,
        evacuationRequired: data.evacuationRequired ?? true,
        reportedAt: new Date().toLocaleTimeString('en-US', { hour12: false }),
      };
    } catch (err) {
      console.warn('Gemini analyze API failed or offline, using fallback heuristic:', err);
      // Resilient fallback logic for VFSTR Vadlamudi
      const lower = (text || '').toLowerCase();
      let type: Incident['type'] = 'FIRE';
      let location = 'Vignan U-Block';
      let severity: Incident['severity'] = 'CRITICAL';
      let affectedPeople = 2;

      if (lower.includes('library') || lower.includes('ntr')) {
        location = 'NTR-Vignan Library';
      } else if (lower.includes('auditorium')) {
        location = 'Vignan University Auditorium';
      } else if (lower.includes('lara playground') || lower.includes('ground')) {
        location = "Vignan's Lara Playground";
      } else if (lower.includes('health') || lower.includes('clinic')) {
        location = 'Vignan Health Center';
      } else if (lower.includes('visvesvaraya') || lower.includes('lab')) {
        location = 'Visvesvaraya Block';
      } else if (lower.includes('pond') || lower.includes('water') || lower.includes('flood')) {
        location = 'Vignan Pond';
        type = 'WEATHER';
      } else if (lower.includes('bus') || lower.includes('rtc') || lower.includes('accident')) {
        location = 'RTC Bus Stop';
        type = 'ACCIDENT';
      } else if (lower.includes('security') || lower.includes('crowd') || lower.includes('protest')) {
        type = 'SECURITY';
      } else if (lower.includes('medical') || lower.includes('heart') || lower.includes('fainted')) {
        type = 'MEDICAL';
      }

      if (lower.includes('fire') || lower.includes('smoke') || lower.includes('aag')) {
        type = 'FIRE';
        severity = 'CRITICAL';
      }

      const matchNum = lower.match(/(\d+)\s*(people|students|injured|casualties)/);
      if (matchNum) {
        affectedPeople = parseInt(matchNum[1], 10);
      }

      return {
        type,
        title: `${severity} ${type} at ${location}`,
        location,
        severity,
        severityReason: 'Automated VFSTR emergency heuristic fallback',
        description: text || 'Emergency incident reported via CERA interface.',
        affectedPeople,
        medicalAssistanceRequired: affectedPeople > 0 || type === 'FIRE' || type === 'MEDICAL',
        evacuationRequired: type === 'FIRE' || severity === 'CRITICAL',
        reportedAt: new Date().toLocaleTimeString('en-US', { hour12: false }),
      };
    }
  }

  public async chatCommand(command: string, context?: any): Promise<string> {
    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, context }),
      });
      if (!response.ok) throw new Error('Chat API failed');
      const data = await response.json();
      return data.reply;
    } catch (e) {
      return 'CERA Command Core: Incident received. Multi-agent coordination active.';
    }
  }
}

export const geminiService = new GeminiService();
