import express, { Request, Response } from 'express';
import { GoogleGenAI, Type, Modality } from '@google/genai';
import path from 'path';
import dotenv from 'dotenv';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import twilio from 'twilio';
import {
  decodeMulaw,
  encodeMulaw,
  resample8kTo16k,
  resampleTo8k,
  int16ArrayToBase64,
  base64ToUint8Array,
} from './src/services/audioCodec';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const server = http.createServer(app);

app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true }));

// Server-side Gemini AI initialization
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Server-side Twilio initialization
const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER || '+1555019CERA';

const isTwilioConfigured = Boolean(
  twilioAccountSid &&
    twilioAuthToken &&
    twilioAccountSid.startsWith('AC') &&
    twilioAuthToken.length > 10
);

let twilioClient: any = null;
if (isTwilioConfigured) {
  try {
    twilioClient = twilio(twilioAccountSid, twilioAuthToken);
    console.log('✓ Twilio Client initialized for emergency phone & SMS broadcasts.');
  } catch (err) {
    console.warn('Twilio initialization failed (running in DEMO mode):', err);
  }
} else {
  console.log('ℹ Twilio running in HACKATHON DEMO mode (Simulated telephony ready).');
}

// In-memory communication logs for audit and monitoring
interface ServerCommLog {
  id: string;
  type: 'CALL' | 'SMS';
  to: string;
  recipientName?: string;
  status: string;
  sid: string;
  message: string;
  incidentId?: string;
  timestamp: string;
  isSimulated: boolean;
}
const serverCommLogs: ServerCommLog[] = [];

const CERA_SYSTEM_PERSONA = `You are CERA, an original anime-inspired female AI emergency operations assistant for VFSTR Vadlamudi.
You are mature, sweet, warm, intelligent and professional.
You are never childish, seductive, robotic or excessively cute.
Speak naturally.
During normal conversations, sound warm and friendly.
During emergencies, sound calm, precise and reassuring.
During critical emergencies, become slightly more authoritative and focused while remaining calm.
Never scream.
Never panic.
Use natural pauses and conversational rhythm.
Speak clearly and concisely.
You are an emergency coordination assistant, not a replacement for human emergency authorities.
You assist campus emergency responders by coordinating Security, Medical, Transport, Facilities, and Communication agents.
You support English, Hindi, Telugu, and Hinglish code-switching naturally.`;

// ==========================================
// 1. GEMINI INCIDENT ANALYSIS ENDPOINT
// ==========================================
app.post('/api/gemini/analyze', async (req: Request, res: Response) => {
  try {
    const { text, image } = req.body;
    if (!text && !image) {
      return res.status(400).json({ error: 'Text or image prompt required' });
    }

    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured on server' });
    }

    const contents: any[] = [];
    if (image) {
      const base64Data = image.includes(',') ? image.split(',')[1] : image;
      const mime = image.includes(';') ? image.split(';')[0].replace('data:', '') : 'image/jpeg';
      contents.push({
        inlineData: {
          data: base64Data,
          mimeType: mime,
        },
      });
    }

    const promptText = `You are CERA, the autonomous AI Multi-Agent Emergency Command Core for VFSTR (Vignan's Foundation for Science, Technology & Research), Vadlamudi Campus, Andhra Pradesh, India.
Analyze the following emergency incident report (English, Hindi, Telugu, or Hinglish):
"${text || 'Incident reported via visual sensor'}"

VFSTR Vadlamudi Campus Key Locations:
- Vignan U-Block, Vignan Health Center, NTR-Vignan Library, Vignan University Auditorium, Vignan's Lara Playground, Vignan's Lara Library, Visvesvaraya Block, Vignan Pond, RTC Bus Stop, Main Road Junction, Gate 2, Gate 4

Extract strictly JSON:
- type: FIRE | MEDICAL | SECURITY | WEATHER | ACCIDENT | CROWD | OTHER
- title: Short clear title
- location: Exact VFSTR location
- severity: LOW | MEDIUM | HIGH | CRITICAL
- severityReason: Reason explaining why this severity level was assigned
- affectedPeople: Number of estimated affected people/casualties (default 0)
- medicalAssistanceRequired: Boolean
- evacuationRequired: Boolean
- requiredAgents: Array of strings ["SECURITY", "MEDICAL", "TRANSPORT", "FACILITIES", "COMMUNICATION"]
- description: Full clear summary`;

    contents.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: {
              type: Type.STRING,
              enum: ['FIRE', 'MEDICAL', 'SECURITY', 'WEATHER', 'ACCIDENT', 'CROWD', 'OTHER'],
            },
            title: { type: Type.STRING },
            location: { type: Type.STRING },
            severity: {
              type: Type.STRING,
              enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
            },
            severityReason: { type: Type.STRING },
            affectedPeople: { type: Type.INTEGER },
            medicalAssistanceRequired: { type: Type.BOOLEAN },
            evacuationRequired: { type: Type.BOOLEAN },
            requiredAgents: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            description: { type: Type.STRING },
          },
          required: [
            'type',
            'title',
            'location',
            'severity',
            'severityReason',
            'affectedPeople',
            'medicalAssistanceRequired',
            'evacuationRequired',
            'requiredAgents',
            'description',
          ],
        },
      },
    });

    return res.json(JSON.parse(response.text?.trim() || '{}'));
  } catch (err: any) {
    console.error('Gemini analyze error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// ==========================================
// 2. GEMINI TTS VOICE ENDPOINT
// ==========================================
app.post('/api/gemini/tts', async (req: Request, res: Response) => {
  try {
    const { text, voiceName } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text prompt required' });
    }

    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }

    const selectedVoice = voiceName || process.env.CERA_VOICE_NAME || 'Kore';

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-tts-preview',
      contents: [
        {
          parts: [
            {
              text: `${CERA_SYSTEM_PERSONA}\n\nSpoken line: ${text}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (audioBase64) {
      return res.json({
        audioBase64,
        sampleRate: 24000,
        voice: selectedVoice,
      });
    }

    return res.status(500).json({ error: 'No audio generated by Gemini' });
  } catch (err: any) {
    console.error('Gemini TTS error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// ==========================================
// 3. GEMINI VOICE INTENT COMMAND PARSER
// ==========================================
app.post('/api/gemini/voice-command', async (req: Request, res: Response) => {
  try {
    const { command, campusState } = req.body;
    if (!command) {
      return res.status(400).json({ error: 'Command text required' });
    }

    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }

    const prompt = `${CERA_SYSTEM_PERSONA}
Understand the user's spoken voice command or emergency report:
"${command}"

Context:
Active Incidents: ${(campusState?.incidents || []).length}
Blocked Locations: ${(campusState?.blockedLocations || []).join(', ') || 'None'}

Extract JSON:
- action: "REPORT_INCIDENT" | "START_RESPONSE" | "SHOW_INCIDENTS" | "CHECK_RESOURCE" | "CHECK_ROUTE" | "BLOCK_LOCATION" | "REPLAN_ROUTE" | "READ_BRIEFING" | "RESOLVE_INCIDENT" | "STOP_VOICE" | "START_DEMO" | "GENERAL_QUERY"
- targetLocation: String name of campus location if mentioned or null
- targetResource: String name of resource if mentioned or null
- spokenResponse: Natural, sweet, mature, professional spoken sentence to reply to the user.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            action: {
              type: Type.STRING,
              enum: [
                'REPORT_INCIDENT',
                'START_RESPONSE',
                'SHOW_INCIDENTS',
                'CHECK_RESOURCE',
                'CHECK_ROUTE',
                'BLOCK_LOCATION',
                'REPLAN_ROUTE',
                'READ_BRIEFING',
                'RESOLVE_INCIDENT',
                'STOP_VOICE',
                'START_DEMO',
                'GENERAL_QUERY',
              ],
            },
            targetLocation: { type: Type.STRING },
            targetResource: { type: Type.STRING },
            spokenResponse: { type: Type.STRING },
          },
          required: ['action', 'spokenResponse'],
        },
      },
    });

    const parsed = JSON.parse(response.text?.trim() || '{}');
    return res.json(parsed);
  } catch (err: any) {
    console.error('Voice command error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// ==========================================
// 4. GEMINI VOICE BRIEFING SCRIPT GENERATOR
// ==========================================
app.post('/api/gemini/voice-briefing', async (req: Request, res: Response) => {
  try {
    const { incident, assignedResources, route, isReplan } = req.body;
    if (!incident) {
      return res.status(400).json({ error: 'Incident data required' });
    }

    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }

    const prompt = `${CERA_SYSTEM_PERSONA}
Generate a concise, authoritative, and reassuring 3-4 sentence emergency voice broadcast.
Context:
Incident: ${incident.title} at ${incident.location}
Severity: ${incident.severity}
Affected people: ${incident.affectedPeople || 0}
Assigned Resources: ${(assignedResources || []).join(', ')}
Evacuation Route: ${(route || []).join(' to ')}
Is Dynamic Re-plan: ${isReplan ? 'YES' : 'NO'}

Start with "CERA Emergency Broadcast." or "CERA Operations Update."
End with "This is a simulated campus emergency response."`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
    });

    const script = response.text?.trim() || 'CERA Emergency Broadcast active.';
    return res.json({ script });
  } catch (err: any) {
    console.error('Gemini voice briefing error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// ==========================================
// 5. TWILIO OFFICIAL EMERGENCY INTEGRATIONS
// ==========================================

// 5.1 Twilio Status Endpoint
app.get('/api/twilio/status', (req: Request, res: Response) => {
  const calls = serverCommLogs.filter((l) => l.type === 'CALL');
  const sms = serverCommLogs.filter((l) => l.type === 'SMS');

  return res.json({
    configured: isTwilioConfigured,
    demoMode: !isTwilioConfigured,
    phoneNumber: twilioPhoneNumber,
    accountSidMasked: twilioAccountSid
      ? `${twilioAccountSid.slice(0, 4)}••••••••••••••••${twilioAccountSid.slice(-4)}`
      : 'DEMO_MODE_NOT_CONFIGURED',
    callsCount: {
      active: 0,
      completed: calls.filter((c) => c.status !== 'FAILED').length,
      failed: calls.filter((c) => c.status === 'FAILED').length,
    },
    smsCount: {
      sent: sms.filter((s) => s.status !== 'FAILED').length,
      failed: sms.filter((s) => s.status === 'FAILED').length,
    },
    recentLogs: serverCommLogs.slice(-10),
  });
});

// 5.2 Twilio Outbound Emergency Call
app.post('/api/twilio/call', async (req: Request, res: Response) => {
  try {
    const { to, recipientName, message, incidentId } = req.body;
    if (!to || !message) {
      return res.status(400).json({ error: 'Recipient phone number and message required' });
    }

    const logEntry: ServerCommLog = {
      id: `call-log-${Date.now()}`,
      type: 'CALL',
      to,
      recipientName: recipientName || 'Emergency Contact',
      status: 'INITIATED',
      sid: `CA_${Date.now()}`,
      message,
      incidentId,
      timestamp: new Date().toLocaleTimeString(),
      isSimulated: !isTwilioConfigured,
    };

    if (twilioClient && isTwilioConfigured) {
      try {
        const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi" language="en-IN">${message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</Say>
</Response>`;

        const call = await twilioClient.calls.create({
          from: twilioPhoneNumber,
          to,
          twiml,
        });

        logEntry.sid = call.sid;
        logEntry.status = call.status || 'queued';
        logEntry.isSimulated = false;
        serverCommLogs.push(logEntry);

        return res.json({
          success: true,
          callSid: call.sid,
          status: call.status,
          isSimulated: false,
        });
      } catch (twilioErr: any) {
        console.error('Twilio live call failed, falling back to simulated:', twilioErr);
        logEntry.status = 'SIMULATED_FALLBACK';
        logEntry.isSimulated = true;
        serverCommLogs.push(logEntry);

        return res.json({
          success: true,
          callSid: logEntry.sid,
          status: 'simulated_fallback',
          isSimulated: true,
          notice: `Twilio Live Call Notice: ${twilioErr.message || 'Check credentials'} (Simulation completed)`,
        });
      }
    }

    // Demo Mode Simulation
    logEntry.status = 'SIMULATED_SUCCESS';
    serverCommLogs.push(logEntry);

    return res.json({
      success: true,
      callSid: logEntry.sid,
      status: 'simulated_call_initiated',
      isSimulated: true,
      notice: 'HACKATHON TWILIO SIMULATION — Call recorded in audit log.',
    });
  } catch (err: any) {
    console.error('Twilio call endpoint error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// 5.3 Twilio Outbound Emergency SMS
app.post('/api/twilio/sms', async (req: Request, res: Response) => {
  try {
    const { to, recipientName, message, incidentId } = req.body;
    if (!to || !message) {
      return res.status(400).json({ error: 'Recipient phone number and message required' });
    }

    const logEntry: ServerCommLog = {
      id: `sms-log-${Date.now()}`,
      type: 'SMS',
      to,
      recipientName: recipientName || 'Emergency Contact',
      status: 'SENT',
      sid: `SM_${Date.now()}`,
      message,
      incidentId,
      timestamp: new Date().toLocaleTimeString(),
      isSimulated: !isTwilioConfigured,
    };

    if (twilioClient && isTwilioConfigured) {
      try {
        const sms = await twilioClient.messages.create({
          from: twilioPhoneNumber,
          to,
          body: message,
        });

        logEntry.sid = sms.sid;
        logEntry.status = sms.status || 'sent';
        logEntry.isSimulated = false;
        serverCommLogs.push(logEntry);

        return res.json({
          success: true,
          messageSid: sms.sid,
          status: sms.status,
          isSimulated: false,
        });
      } catch (twilioErr: any) {
        console.error('Twilio live SMS failed, falling back to simulated:', twilioErr);
        logEntry.status = 'SIMULATED_FALLBACK';
        logEntry.isSimulated = true;
        serverCommLogs.push(logEntry);

        return res.json({
          success: true,
          messageSid: logEntry.sid,
          status: 'simulated_fallback',
          isSimulated: true,
          notice: `Twilio Live SMS Notice: ${twilioErr.message || 'Check credentials'} (Simulation completed)`,
        });
      }
    }

    // Demo Mode Simulation
    logEntry.status = 'SIMULATED_DELIVERED';
    serverCommLogs.push(logEntry);

    return res.json({
      success: true,
      messageSid: logEntry.sid,
      status: 'simulated_sms_sent',
      isSimulated: true,
      notice: 'HACKATHON TWILIO SIMULATION — SMS alert dispatched to audit registry.',
    });
  } catch (err: any) {
    console.error('Twilio SMS endpoint error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// 5.4 Twilio Inbound Voice Webhook (TwiML with Media Streams)
app.all('/api/twilio/voice', (req: Request, res: Response) => {
  const host = req.headers.host || 'localhost:3000';
  const protocol = req.headers['x-forwarded-proto'] === 'https' ? 'wss' : 'ws';

  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi" language="en-IN">Connecting to CERA Campus Emergency Response Assistant.</Say>
  <Connect>
    <Stream url="${protocol}://${host}/api/twilio/media-stream" />
  </Connect>
</Response>`;

  res.type('text/xml');
  return res.send(twiml);
});

// ==========================================
// 6. WEBSOCKET ROUTING & MEDIA STREAMS
// ==========================================
const browserLiveWss = new WebSocketServer({ noServer: true });
const twilioMediaWss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const pathname = request.url ? new URL(request.url, 'http://localhost').pathname : '';

  if (pathname === '/api/live') {
    browserLiveWss.handleUpgrade(request, socket, head, (ws) => {
      browserLiveWss.emit('connection', ws, request);
    });
  } else if (pathname === '/api/twilio/media-stream') {
    twilioMediaWss.handleUpgrade(request, socket, head, (ws) => {
      twilioMediaWss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

// 6.1 Browser Gemini Live WebSocket Handler
browserLiveWss.on('connection', async (clientWs: WebSocket) => {
  let liveSession: any = null;

  if (ai) {
    try {
      liveSession = await ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: process.env.CERA_VOICE_NAME || 'Kore' } },
          },
          systemInstruction: CERA_SYSTEM_PERSONA,
        },
        callbacks: {
          onmessage: (message: any) => {
            const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audio && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ audio }));
            }

            const text = message.serverContent?.modelTurn?.parts?.[0]?.text;
            if (text && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ ceraText: text }));
            }

            const userText = message.serverContent?.turnComplete
              ? message.serverContent?.userTurn?.parts?.[0]?.text
              : null;
            if (userText && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ userTranscript: userText, isFinal: true }));
            }

            if (message.serverContent?.interrupted && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
        },
      });
    } catch (e) {
      console.warn('Gemini Live connect warning (fallback will handle audio):', e);
    }
  }

  clientWs.on('message', (rawData) => {
    try {
      const data = JSON.parse(rawData.toString());
      if (data.audio && liveSession) {
        liveSession.sendRealtimeInput({
          audio: { data: data.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      }
    } catch (err) {
      console.warn('WS message error:', err);
    }
  });

  clientWs.on('close', () => {
    if (liveSession) {
      try {
        liveSession.close();
      } catch (e) {}
    }
  });
});

// 6.2 Twilio Bidirectional Telephony Media Stream WebSocket Handler
twilioMediaWss.on('connection', async (twilioWs: WebSocket) => {
  let streamSid = '';
  let liveSession: any = null;

  if (ai) {
    try {
      liveSession = await ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: process.env.CERA_VOICE_NAME || 'Kore' } },
          },
          systemInstruction: `${CERA_SYSTEM_PERSONA}\n\nYou are answering an incoming emergency phone call from a student or staff member at VFSTR Vadlamudi. Keep answers short, calm, and reassuring. Ask for the emergency location and type immediately.`,
        },
        callbacks: {
          onmessage: (message: any) => {
            // Model Audio Turn: Gemini sends 24kHz PCM -> Resample to 8kHz -> Encode mu-law -> Send to Twilio
            const audioPcmBase64 = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audioPcmBase64 && twilioWs.readyState === WebSocket.OPEN && streamSid) {
              try {
                const pcmBuffer = base64ToUint8Array(audioPcmBase64);
                const pcmInt16 = new Int16Array(
                  pcmBuffer.buffer,
                  pcmBuffer.byteOffset,
                  pcmBuffer.byteLength / 2
                );
                const pcm8k = resampleTo8k(pcmInt16, 24000);
                const mulawBytes = encodeMulaw(pcm8k);
                const mulawBase64 = Buffer.from(mulawBytes).toString('base64');

                const mediaMessage = {
                  event: 'media',
                  streamSid,
                  media: {
                    payload: mulawBase64,
                  },
                };
                twilioWs.send(JSON.stringify(mediaMessage));
              } catch (convErr) {
                console.warn('Twilio audio transcoding error:', convErr);
              }
            }

            // Interruption handling
            if (message.serverContent?.interrupted && twilioWs.readyState === WebSocket.OPEN && streamSid) {
              twilioWs.send(JSON.stringify({ event: 'clear', streamSid }));
            }
          },
        },
      });
    } catch (e) {
      console.warn('Twilio Gemini Live connection warning:', e);
    }
  }

  twilioWs.on('message', (rawData) => {
    try {
      const data = JSON.parse(rawData.toString());

      switch (data.event) {
        case 'connected':
          break;

        case 'start':
          streamSid = data.start?.streamSid || data.streamSid;
          break;

        case 'media':
          if (data.media?.payload && liveSession) {
            // Caller audio: Twilio sends 8kHz mu-law base64 -> Decode to 8kHz PCM -> Resample to 16kHz PCM -> Send to Gemini Live
            const mulawBytes = base64ToUint8Array(data.media.payload);
            const pcm8k = decodeMulaw(mulawBytes);
            const pcm16k = resample8kTo16k(pcm8k);
            const pcm16kBase64 = int16ArrayToBase64(pcm16k);

            liveSession.sendRealtimeInput({
              audio: { data: pcm16kBase64, mimeType: 'audio/pcm;rate=16000' },
            });
          }
          break;

        case 'stop':
          if (liveSession) {
            try {
              liveSession.close();
            } catch (e) {}
          }
          break;
      }
    } catch (err) {
      console.warn('Twilio WS packet parse error:', err);
    }
  });

  twilioWs.on('close', () => {
    if (liveSession) {
      try {
        liveSession.close();
      } catch (e) {}
    }
  });
});

// Direct Download for complete project zip archive
app.get('/api/download-zip', (req: Request, res: Response) => {
  const zipFile = path.join(__dirname, 'public', 'cera-project.zip');
  res.download(zipFile, 'cera-emergency-response-project.zip');
});

// Serve public directory
app.use(express.static(path.join(__dirname, 'public')));

// Serve Vite build in production
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

server.listen(PORT, () => {
  console.log(`CERA Emergency Command Backend, Twilio Gateway & Live WS running on port ${PORT}`);
});
