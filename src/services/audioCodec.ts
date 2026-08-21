/**
 * ITU-T G.711 μ-law (PCMU) 8kHz <--> 16-bit Linear PCM Audio Transcoder
 * Handles bidirectional telephony audio streams for Twilio Media Streams & Gemini Live API.
 */

// Lookup table for fast 8-bit mu-law to 16-bit linear PCM conversion
const MULAW_TO_LINEAR_TABLE = new Int16Array(256);
for (let i = 0; i < 256; i++) {
  let byte = ~i;
  const sign = byte & 0x80 ? -1 : 1;
  const exponent = (byte >> 4) & 0x07;
  const mantissa = byte & 0x0f;
  let sample = ((mantissa << 3) + 0x84) << exponent;
  sample -= 0x84;
  MULAW_TO_LINEAR_TABLE[i] = sign * sample;
}

/**
 * Decode mu-law 8kHz byte buffer into 16-bit Linear PCM samples (-32768 to 32767)
 */
export function decodeMulaw(mulawBuffer: Uint8Array): Int16Array {
  const pcm = new Int16Array(mulawBuffer.length);
  for (let i = 0; i < mulawBuffer.length; i++) {
    pcm[i] = MULAW_TO_LINEAR_TABLE[mulawBuffer[i]];
  }
  return pcm;
}

/**
 * Encode a single 16-bit linear PCM sample into an 8-bit mu-law byte
 */
export function linearSampleToMulaw(pcmSample: number): number {
  const BIAS = 0x84;
  const CLIP = 32635;

  let sign = pcmSample < 0 ? 0x80 : 0;
  if (pcmSample < 0) pcmSample = -pcmSample;
  if (pcmSample > CLIP) pcmSample = CLIP;

  pcmSample = pcmSample + BIAS;
  let exponent = 7;
  for (let expMask = 0x4000; (pcmSample & expMask) === 0 && exponent > 0; expMask >>= 1) {
    exponent--;
  }

  const mantissa = (pcmSample >> (exponent + 3)) & 0x0f;
  const mulawByte = ~(sign | (exponent << 4) | mantissa);
  return mulawByte & 0xff;
}

/**
 * Encode 16-bit Linear PCM array into mu-law 8-bit buffer
 */
export function encodeMulaw(pcmSamples: Int16Array): Uint8Array {
  const mulaw = new Uint8Array(pcmSamples.length);
  for (let i = 0; i < pcmSamples.length; i++) {
    mulaw[i] = linearSampleToMulaw(pcmSamples[i]);
  }
  return mulaw;
}

/**
 * Upsample 8kHz Linear PCM to 16kHz Linear PCM (2x linear interpolation)
 */
export function resample8kTo16k(pcm8k: Int16Array): Int16Array {
  const pcm16k = new Int16Array(pcm8k.length * 2);
  for (let i = 0; i < pcm8k.length; i++) {
    pcm16k[i * 2] = pcm8k[i];
    if (i < pcm8k.length - 1) {
      pcm16k[i * 2 + 1] = Math.round((pcm8k[i] + pcm8k[i + 1]) / 2);
    } else {
      pcm16k[i * 2 + 1] = pcm8k[i];
    }
  }
  return pcm16k;
}

/**
 * Downsample 24kHz or 16kHz Linear PCM to 8kHz Linear PCM
 */
export function resampleTo8k(pcmSource: Int16Array, sourceRate: number): Int16Array {
  if (sourceRate === 8000) return pcmSource;
  const ratio = sourceRate / 8000;
  const targetLength = Math.round(pcmSource.length / ratio);
  const target = new Int16Array(targetLength);

  for (let i = 0; i < targetLength; i++) {
    const srcIndex = Math.floor(i * ratio);
    target[i] = pcmSource[Math.min(srcIndex, pcmSource.length - 1)];
  }
  return target;
}

/**
 * Helper: Int16Array to Base64 Linear PCM (16-bit Little Endian)
 */
export function int16ArrayToBase64(int16: Int16Array): string {
  const bytes = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return Buffer.from(bytes).toString('base64');
}

/**
 * Helper: Base64 String to Uint8Array
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  const buffer = Buffer.from(base64, 'base64');
  return new Uint8Array(buffer);
}
