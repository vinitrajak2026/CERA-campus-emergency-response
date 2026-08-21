import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, Plugin } from 'vite';
import { GoogleGenAI, Type, Modality } from '@google/genai';
import dotenv from 'dotenv';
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

function geminiDevApiPlugin(): Plugin {
  let ai: GoogleGenAI | null = null;
  const apiKey = process.env.GEMINI_API_KEY;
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

  // Twilio setup in dev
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
    } catch (err) {
      console.warn('Dev Twilio initialization notice:', err);
    }
  }

  const devCommLogs: Array<{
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
  }> = [];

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
You are an emergency coordination assistant, not a replacement for human emergency authorities.`;

  return {
    name: 'cera-gemini-api-dev-middleware',
    configureServer(server) {
      // Setup WebSockets on dev server
      if (server.httpServer) {
        const liveWss = new WebSocketServer({ noServer: true });
        const twilioMediaWss = new WebSocketServer({ noServer: true });

        server.httpServer.on('upgrade', (request, socket, head) => {
          const pathname = request.url ? new URL(request.url, 'http://localhost').pathname : '';
          if (pathname === '/api/live') {
            liveWss.handleUpgrade(request, socket, head, (ws) => {
              liveWss.emit('connection', ws, request);
            });
          } else if (pathname === '/api/twilio/media-stream') {
            twilioMediaWss.handleUpgrade(request, socket, head, (ws) => {
              twilioMediaWss.emit('connection', ws, request);
            });
          }
        });

        // 1. Live Browser WebSocket
        liveWss.on('connection', async (clientWs: WebSocket) => {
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
              console.warn('Gemini Live connect dev warning:', e);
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
              console.warn('Dev WS message error:', err);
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

        // 2. Twilio Media Streams WebSocket in Dev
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
                  systemInstruction: `${CERA_SYSTEM_PERSONA}\n\nYou are answering an incoming emergency phone call for VFSTR Vadlamudi. Keep answers short, calm, and reassuring.`,
                },
                callbacks: {
                  onmessage: (message: any) => {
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

                        twilioWs.send(
                          JSON.stringify({
                            event: 'media',
                            streamSid,
                            media: { payload: mulawBase64 },
                          })
                        );
                      } catch (convErr) {
                        console.warn('Dev Twilio audio transcoding error:', convErr);
                      }
                    }

                    if (message.serverContent?.interrupted && twilioWs.readyState === WebSocket.OPEN && streamSid) {
                      twilioWs.send(JSON.stringify({ event: 'clear', streamSid }));
                    }
                  },
                },
              });
            } catch (e) {
              console.warn('Dev Twilio Gemini Live connection warning:', e);
            }
          }

          twilioWs.on('message', (rawData) => {
            try {
              const data = JSON.parse(rawData.toString());
              if (data.event === 'start') {
                streamSid = data.start?.streamSid || data.streamSid;
              } else if (data.event === 'media' && data.media?.payload && liveSession) {
                const mulawBytes = base64ToUint8Array(data.media.payload);
                const pcm8k = decodeMulaw(mulawBytes);
                const pcm16k = resample8kTo16k(pcm8k);
                const pcm16kBase64 = int16ArrayToBase64(pcm16k);
                liveSession.sendRealtimeInput({
                  audio: { data: pcm16kBase64, mimeType: 'audio/pcm;rate=16000' },
                });
              }
            } catch (err) {
              console.warn('Dev Twilio packet parse error:', err);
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
      }

      // HTTP API routes
      server.middlewares.use(async (req, res, next) => {
        // Direct Download Project ZIP
        if (req.url === '/api/download-zip' && req.method === 'GET') {
          const fs = await import('fs');
          const zipPath = path.resolve(__dirname, 'public', 'cera-project.zip');
          if (fs.existsSync(zipPath)) {
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', 'attachment; filename="cera-emergency-response-project.zip"');
            const fileStream = fs.createReadStream(zipPath);
            fileStream.pipe(res);
            return;
          }
        }

        // Twilio Status
        if (req.url === '/api/twilio/status' && req.method === 'GET') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          const calls = devCommLogs.filter((l) => l.type === 'CALL');
          const sms = devCommLogs.filter((l) => l.type === 'SMS');
          res.end(
            JSON.stringify({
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
              recentLogs: devCommLogs.slice(-10),
            })
          );
          return;
        }

        // Twilio Outbound Call
        if (req.url === '/api/twilio/call' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', async () => {
            try {
              const { to, recipientName, message, incidentId } = JSON.parse(body || '{}');
              const logEntry = {
                id: `call-log-${Date.now()}`,
                type: 'CALL' as const,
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
  <Say voice="Polly.Aditi" language="en-IN">${(message || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</Say>
</Response>`;
                  const call = await twilioClient.calls.create({
                    from: twilioPhoneNumber,
                    to,
                    twiml,
                  });
                  logEntry.sid = call.sid;
                  logEntry.status = call.status || 'queued';
                  logEntry.isSimulated = false;
                  devCommLogs.push(logEntry);

                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ success: true, callSid: call.sid, isSimulated: false }));
                  return;
                } catch (liveErr: any) {
                  logEntry.status = 'SIMULATED_FALLBACK';
                  logEntry.isSimulated = true;
                  devCommLogs.push(logEntry);
                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(
                    JSON.stringify({
                      success: true,
                      callSid: logEntry.sid,
                      isSimulated: true,
                      notice: liveErr.message,
                    })
                  );
                  return;
                }
              }

              // Simulated
              devCommLogs.push(logEntry);
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  success: true,
                  callSid: logEntry.sid,
                  status: 'simulated_call_initiated',
                  isSimulated: true,
                })
              );
            } catch (err: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        // Twilio Outbound SMS
        if (req.url === '/api/twilio/sms' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', async () => {
            try {
              const { to, recipientName, message, incidentId } = JSON.parse(body || '{}');
              const logEntry = {
                id: `sms-log-${Date.now()}`,
                type: 'SMS' as const,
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
                  devCommLogs.push(logEntry);

                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ success: true, messageSid: sms.sid, isSimulated: false }));
                  return;
                } catch (liveErr: any) {
                  logEntry.status = 'SIMULATED_FALLBACK';
                  logEntry.isSimulated = true;
                  devCommLogs.push(logEntry);
                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(
                    JSON.stringify({
                      success: true,
                      messageSid: logEntry.sid,
                      isSimulated: true,
                      notice: liveErr.message,
                    })
                  );
                  return;
                }
              }

              // Simulated
              devCommLogs.push(logEntry);
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  success: true,
                  messageSid: logEntry.sid,
                  status: 'simulated_sms_sent',
                  isSimulated: true,
                })
              );
            } catch (err: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        // Twilio Inbound Voice Webhook
        if ((req.url === '/api/twilio/voice' || req.url?.startsWith('/api/twilio/voice')) && (req.method === 'POST' || req.method === 'GET')) {
          const host = req.headers.host || 'localhost:3000';
          const protocol = req.headers['x-forwarded-proto'] === 'https' ? 'wss' : 'ws';
          const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi" language="en-IN">Connecting to CERA Campus Emergency Response Assistant.</Say>
  <Connect>
    <Stream url="${protocol}://${host}/api/twilio/media-stream" />
  </Connect>
</Response>`;
          res.writeHead(200, { 'Content-Type': 'text/xml' });
          res.end(twiml);
          return;
        }

        // 1. Analyze Incident
        if (req.url === '/api/gemini/analyze' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', async () => {
            try {
              const { text, image } = JSON.parse(body || '{}');
              if (!ai) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'GEMINI_API_KEY not configured on server' }));
                return;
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
Analyze the following emergency incident report:
"${text || 'Incident reported via visual sensor'}"

VFSTR Vadlamudi Campus Key Locations:
- Vignan U-Block, Vignan Health Center, NTR-Vignan Library, Vignan University Auditorium, Vignan's Lara Playground, Vignan's Lara Library, Visvesvaraya Block, Vignan Pond, RTC Bus Stop, Main Road Junction, Gate 2, Gate 4

Extract strictly JSON matching schema:
- type: FIRE | MEDICAL | SECURITY | WEATHER | ACCIDENT | CROWD | OTHER
- title: Short clear title
- location: Exact VFSTR location
- severity: LOW | MEDIUM | HIGH | CRITICAL
- severityReason: Reason for severity
- affectedPeople: Number of affected people/casualties (default 0)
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

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(response.text?.trim() || '{}');
            } catch (e: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: e.message || 'Internal Server Error' }));
            }
          });
          return;
        }

        // 2. Gemini TTS
        if (req.url === '/api/gemini/tts' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', async () => {
            try {
              const { text, voiceName } = JSON.parse(body || '{}');
              if (!ai) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'GEMINI_API_KEY not configured on server' }));
                return;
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

              const audioBase64 =
                response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

              if (audioBase64) {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(
                  JSON.stringify({
                    audioBase64,
                    sampleRate: 24000,
                    voice: selectedVoice,
                  })
                );
              } else {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'No audio generated' }));
              }
            } catch (e: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: e.message || 'TTS generation error' }));
            }
          });
          return;
        }

        // 3. Voice Command Intent Parser
        if (req.url === '/api/gemini/voice-command' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', async () => {
            try {
              const { command, campusState } = JSON.parse(body || '{}');
              if (!ai) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'GEMINI_API_KEY not configured' }));
                return;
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

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(response.text?.trim() || '{}');
            } catch (e: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: e.message || 'Error processing command' }));
            }
          });
          return;
        }

        // 4. Voice Emergency Briefing
        if (req.url === '/api/gemini/voice-briefing' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', async () => {
            try {
              const { incident, assignedResources, route, isReplan } = JSON.parse(body || '{}');
              if (!ai) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'GEMINI_API_KEY not configured' }));
                return;
              }

              const prompt = `${CERA_SYSTEM_PERSONA}
Generate a concise, authoritative, and reassuring 3-4 sentence emergency voice broadcast.
Context:
Incident: ${incident?.title} at ${incident?.location}
Severity: ${incident?.severity}
Affected people: ${incident?.affectedPeople || 0}
Assigned Resources: ${(assignedResources || []).join(', ')}
Evacuation Route: ${(route || []).join(' to ')}
Is Dynamic Re-plan: ${isReplan ? 'YES' : 'NO'}`;

              const response = await ai.models.generateContent({
                model: 'gemini-3.7-flash',
                contents: prompt,
              });

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ script: response.text?.trim() || 'CERA Emergency Broadcast active.' }));
            } catch (e: any) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: e.message || 'Briefing error' }));
            }
          });
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), geminiDevApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
