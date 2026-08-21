/**
 * CERA Twilio Emergency Communications Service (Client Side)
 * Manages phone calls, SMS alerts, human approvals, contact directory,
 * and live telephony status.
 */

import {
  EmergencyContact,
  TwilioCommunicationRecord,
  TwilioSystemStatus,
  ActivePhoneCallState,
} from '../types/emergency';

export const DEFAULT_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-sec',
    role: 'Campus Security Chief',
    name: 'Inspector V. Ramesh (Zone West Control)',
    phoneNumber: '+919848012345',
    department: 'VFSTR Security Division',
    channel: 'CALL_AND_SMS',
    priority: 1,
  },
  {
    id: 'contact-med',
    role: 'Health Center Medical Officer',
    name: 'Dr. K. Swathi (Chief Medical Officer)',
    phoneNumber: '+919848023456',
    department: 'Vignan Health Center',
    channel: 'CALL_AND_SMS',
    priority: 1,
  },
  {
    id: 'contact-admin',
    role: 'Campus Registrar & Admin',
    name: 'Prof. M. Sitaramaraju (Administration)',
    phoneNumber: '+919848034567',
    department: 'VFSTR Central Administration',
    channel: 'SMS_ONLY',
    priority: 2,
  },
  {
    id: 'contact-trans',
    role: 'Transport & Fleet Controller',
    name: 'Mr. B. Prasad (Fleet Operations)',
    phoneNumber: '+919848045678',
    department: 'VFSTR Transport & Logistics',
    channel: 'CALL_AND_SMS',
    priority: 2,
  },
  {
    id: 'contact-fire',
    role: 'Facilities & Fire Response Lead',
    name: 'Eng. D. Suresh (Safety & Utilities)',
    phoneNumber: '+919848056789',
    department: 'Facilities & Disaster Management',
    channel: 'CALL_AND_SMS',
    priority: 1,
  },
];

class TwilioClientService {
  private contacts: EmergencyContact[] = [...DEFAULT_EMERGENCY_CONTACTS];
  private communicationHistory: TwilioCommunicationRecord[] = [];
  private activeCall: ActivePhoneCallState | null = null;
  private listeners: (() => void)[] = [];

  constructor() {
    this.initDemoHistory();
  }

  private initDemoHistory() {
    // Initial placeholder history
    this.communicationHistory = [
      {
        id: 'comm-init-1',
        type: 'SMS',
        recipientName: 'Inspector V. Ramesh (Zone West Control)',
        recipientNumber: '+919848012345',
        status: 'DELIVERED',
        message: 'CERA SYSTEM BOOT: Automated emergency broadcast network active for VFSTR Vadlamudi.',
        timestamp: new Date(Date.now() - 3600000).toLocaleTimeString(),
        isSimulated: true,
      },
    ];
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  public getContacts(): EmergencyContact[] {
    return this.contacts;
  }

  public updateContact(contact: EmergencyContact) {
    this.contacts = this.contacts.map((c) => (c.id === contact.id ? contact : c));
    this.notify();
  }

  public addContact(contact: EmergencyContact) {
    this.contacts.push(contact);
    this.notify();
  }

  public getHistory(): TwilioCommunicationRecord[] {
    return [...this.communicationHistory].reverse();
  }

  public getActiveCall(): ActivePhoneCallState | null {
    return this.activeCall;
  }

  public setActiveCall(call: ActivePhoneCallState | null) {
    this.activeCall = call;
    this.notify();
  }

  /**
   * Check Twilio configuration status from backend
   */
  public async checkStatus(): Promise<TwilioSystemStatus> {
    try {
      const res = await fetch('/api/twilio/status');
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Twilio status fetch notice:', e);
    }

    // Default fallback status
    const calls = this.communicationHistory.filter((c) => c.type === 'CALL');
    const sms = this.communicationHistory.filter((c) => c.type === 'SMS');
    return {
      configured: false,
      demoMode: true,
      phoneNumber: '+1 (555) 019-CERA [DEMO]',
      accountSidMasked: 'AC••••••••••••••••••••••••••••••••',
      callsCount: {
        active: this.activeCall ? 1 : 0,
        completed: calls.filter((c) => c.status === 'DELIVERED' || c.status === 'SENT').length,
        failed: calls.filter((c) => c.status === 'FAILED').length,
      },
      smsCount: {
        sent: sms.filter((s) => s.status === 'DELIVERED' || s.status === 'SENT').length,
        failed: sms.filter((s) => s.status === 'FAILED').length,
      },
    };
  }

  /**
   * Initiate Outbound Emergency Phone Call
   */
  public async makeEmergencyCall(
    recipientNumber: string,
    recipientName: string,
    message: string,
    incidentId?: string
  ): Promise<TwilioCommunicationRecord> {
    const recordId = `call-${Date.now()}`;
    const record: TwilioCommunicationRecord = {
      id: recordId,
      type: 'CALL',
      recipientName,
      recipientNumber,
      status: 'EXECUTING',
      message,
      incidentId,
      timestamp: new Date().toLocaleTimeString(),
    };

    this.communicationHistory.push(record);
    this.notify();

    try {
      const res = await fetch('/api/twilio/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipientNumber,
          recipientName,
          message,
          incidentId,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        record.status = data.isSimulated ? 'SIMULATED' : 'SENT';
        record.sid = data.callSid;
        record.isSimulated = data.isSimulated;
      } else {
        record.status = 'FAILED';
        record.error = data.error || 'Twilio call failed';
      }
    } catch (e: any) {
      record.status = 'FAILED';
      record.error = e.message || 'Network error';
    }

    this.notify();
    return record;
  }

  /**
   * Send Emergency SMS Alert
   */
  public async sendEmergencySMS(
    recipientNumber: string,
    recipientName: string,
    message: string,
    incidentId?: string
  ): Promise<TwilioCommunicationRecord> {
    const recordId = `sms-${Date.now()}`;
    const record: TwilioCommunicationRecord = {
      id: recordId,
      type: 'SMS',
      recipientName,
      recipientNumber,
      status: 'EXECUTING',
      message,
      incidentId,
      timestamp: new Date().toLocaleTimeString(),
    };

    this.communicationHistory.push(record);
    this.notify();

    try {
      const res = await fetch('/api/twilio/sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipientNumber,
          recipientName,
          message,
          incidentId,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        record.status = data.isSimulated ? 'SIMULATED' : 'DELIVERED';
        record.sid = data.messageSid;
        record.isSimulated = data.isSimulated;
      } else {
        record.status = 'FAILED';
        record.error = data.error || 'Twilio SMS failed';
      }
    } catch (e: any) {
      record.status = 'FAILED';
      record.error = e.message || 'Network error';
    }

    this.notify();
    return record;
  }

  /**
   * Broadcast Emergency Alert to all high-priority contacts
   */
  public async broadcastEmergencyAlert(
    message: string,
    incidentId?: string
  ): Promise<TwilioCommunicationRecord[]> {
    const records: TwilioCommunicationRecord[] = [];
    for (const contact of this.contacts) {
      if (contact.channel === 'CALL_AND_SMS' || contact.channel === 'SMS_ONLY') {
        const smsRecord = await this.sendEmergencySMS(
          contact.phoneNumber,
          contact.name,
          message,
          incidentId
        );
        records.push(smsRecord);
      }
    }
    return records;
  }

  /**
   * Simulate or initiate Bidirectional Incoming Emergency Call
   */
  public async simulateIncomingCall(
    callerNumber = '+919848012345',
    scenario = 'FIRE_UBLOCK'
  ): Promise<void> {
    const callSid = `CA_SIM_${Date.now()}`;
    const initialCall: ActivePhoneCallState = {
      callSid,
      caller: callerNumber,
      status: 'INCOMING',
      audioStreaming: true,
      isSpeaking: false,
      transcripts: [],
    };

    this.activeCall = initialCall;
    this.notify();

    // Call connected
    setTimeout(() => {
      if (!this.activeCall) return;
      this.activeCall.status = 'IN_PROGRESS';
      this.activeCall.isSpeaking = true;
      this.activeCall.transcripts.push({
        speaker: 'CERA',
        text: 'CERA Emergency Response Core. What campus emergency are you reporting?',
        timestamp: new Date().toLocaleTimeString(),
      });
      this.notify();
    }, 1000);

    // Caller responds
    setTimeout(() => {
      if (!this.activeCall) return;
      this.activeCall.isSpeaking = false;
      this.activeCall.transcripts.push({
        speaker: 'CALLER',
        text: 'U Block mein fire hai aur do students injured hain!',
        timestamp: new Date().toLocaleTimeString(),
      });
      this.notify();
    }, 2800);

    // CERA confirms & coordinates
    setTimeout(() => {
      if (!this.activeCall) return;
      this.activeCall.isSpeaking = true;
      this.activeCall.transcripts.push({
        speaker: 'CERA',
        text: 'Understood. Critical fire at Vignan U-Block with two casualties. Security and medical response teams are being dispatched immediately.',
        timestamp: new Date().toLocaleTimeString(),
      });
      this.notify();
    }, 4500);

    // Call concludes
    setTimeout(() => {
      if (!this.activeCall) return;
      this.activeCall.isSpeaking = false;
      this.activeCall.status = 'COMPLETED';
      this.notify();

      setTimeout(() => {
        this.activeCall = null;
        this.notify();
      }, 4000);
    }, 8500);
  }

  public endActiveCall() {
    if (this.activeCall) {
      this.activeCall.status = 'TERMINATED';
      this.notify();
      setTimeout(() => {
        this.activeCall = null;
        this.notify();
      }, 1000);
    }
  }
}

export const twilioService = new TwilioClientService();
