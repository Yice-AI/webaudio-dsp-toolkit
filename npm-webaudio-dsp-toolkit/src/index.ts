export interface WavPcm { samples: Float32Array; sampleRate: number; channels: number; bitDepth: 16 | 24 }

const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));

/** Trim to the nearest zero crossing around the requested boundaries. */
export function trimZeroCrossing(samples: Float32Array, start = 0, end = samples.length, searchRadius = 2048): Float32Array {
  let s = Math.max(0, Math.min(samples.length, Math.floor(start)));
  let e = Math.max(s, Math.min(samples.length, Math.floor(end)));
  const crossing = (index: number, direction: number) => {
    const lo = Math.max(1, index - searchRadius), hi = Math.min(samples.length - 1, index + searchRadius);
    let best = index, distance = Infinity;
    for (let i = lo; i <= hi; i++) {
      if (samples[i - 1] === 0 || samples[i] === 0 || samples[i - 1] * samples[i] < 0) {
        const d = Math.abs(i - index);
        if (d < distance) { best = i; distance = d; }
      }
    }
    return direction < 0 ? Math.min(samples.length, best) : best;
  };
  if (s > 0) s = crossing(s, 1);
  if (e < samples.length) e = crossing(e, -1);
  if (e < s) e = s;
  return samples.slice(s, e);
}

const KS_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KS_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Detect tempo from an energy-envelope autocorrelation and key via chroma profile correlation. */
export function detectBpmAndKey(samples: Float32Array, sampleRate: number): { bpm: number; key: string; confidence: number } {
  if (!samples.length || sampleRate <= 0) return { bpm: 0, key: 'C major', confidence: 0 };
  const frame = Math.max(64, Math.round(sampleRate * 0.01));
  const env: number[] = [];
  for (let i = 0; i < samples.length; i += frame) { let sum = 0; const end = Math.min(samples.length, i + frame); for (let j = i; j < end; j++) sum += samples[j] * samples[j]; env.push(Math.sqrt(sum / (end - i))); }
  const minLag = Math.max(1, Math.floor(60 / 220 / (frame / sampleRate))), maxLag = Math.min(env.length - 1, Math.ceil(60 / 40 / (frame / sampleRate)));
  let bestLag = 0, best = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) { let c = 0; for (let i = lag; i < env.length; i++) c += env[i] * env[i - lag]; if (c > best) { best = c; bestLag = lag; } }
  const bpm = bestLag ? Math.round((60 * sampleRate) / (bestLag * frame) * 10) / 10 : 0;
  const chroma = new Array(12).fill(0); const fftSize = Math.min(8192, 1 << Math.ceil(Math.log2(Math.min(samples.length, 8192))));
  for (let k = 0; k < 12; k++) { const freq = 440 * Math.pow(2, (k - 9) / 12); let re = 0, im = 0; for (let n = 0; n < Math.min(samples.length, fftSize); n++) { const a = 2 * Math.PI * freq * n / sampleRate; re += samples[n] * Math.cos(a); im -= samples[n] * Math.sin(a); } chroma[k] = Math.hypot(re, im); }
  const score = (profile: number[], root: number) => profile.reduce((sum, v, i) => sum + v * chroma[(i + root) % 12], 0);
  let top = -Infinity, second = -Infinity, label = 'C major';
  for (let root = 0; root < 12; root++) for (const [profile, mode] of [[KS_MAJOR, 'major'], [KS_MINOR, 'minor']] as const) { const value = score(profile, root); if (value > top) { second = top; top = value; label = `${NAMES[root]} ${mode}`; } else if (value > second) second = value; }
  return { bpm, key: label, confidence: top > 0 ? Math.max(0, Math.min(1, (top - second) / top)) : 0 };
}

/** Peak dBFS normalization with cosine fades at both ends. */
export function normalizeLoudness(samples: Float32Array, targetDb = -1, fadeSamples = 256): Float32Array {
  let peak = 0; for (const s of samples) peak = Math.max(peak, Math.abs(s));
  const gain = peak ? Math.pow(10, targetDb / 20) / peak : 1; const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) { let fade = 1; if (fadeSamples > 0 && i < fadeSamples) fade *= (1 - Math.cos(Math.PI * i / fadeSamples)) / 2; const tail = samples.length - 1 - i; if (fadeSamples > 0 && tail < fadeSamples) fade *= (1 - Math.cos(Math.PI * tail / fadeSamples)) / 2; out[i] = clamp(samples[i] * gain * fade); }
  return out;
}

function biquad(input: Float32Array, sampleRate: number, freq: number, q: number, gainDb: number): Float32Array {
  const A = Math.pow(10, gainDb / 40), w = 2 * Math.PI * freq / sampleRate, c = Math.cos(w), s = Math.sin(w), alpha = s / (2 * q);
  let b0 = 1 + alpha * A, b1 = -2 * c, b2 = 1 - alpha * A, a0 = 1 + alpha / A, a1 = -2 * c, a2 = 1 - alpha / A;
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; const out = new Float32Array(input.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < input.length; i++) { const x = input[i]; const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y; }
  return out;
}

/** Apply five peaking Biquad bands at 60, 230, 910, 3.6k and 14kHz. */
export function applyFiveBandEq(samples: Float32Array, sampleRate: number, gainsDb: number[] = [0, 0, 0, 0, 0]): Float32Array {
  const freqs = [60, 230, 910, 3600, 14000]; let out = samples.slice(); for (let i = 0; i < 5; i++) out = biquad(out, sampleRate, Math.min(freqs[i], sampleRate / 2 - 1), 1 / Math.SQRT2, gainsDb[i] || 0); return out;
}

/** Encode interleaved Float32 PCM into a metadata-free RIFF/WAV container. */
export function encodeWavPcm(samples: Float32Array, sampleRate: number, channels = 1, bitDepth: 16 | 24 = 16): ArrayBuffer {
  const count = samples.length, bytes = bitDepth === 24 ? 3 : 2, dataSize = count * bytes, out = new ArrayBuffer(44 + dataSize), v = new DataView(out); const put = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  put(0, 'RIFF'); v.setUint32(4, 36 + dataSize, true); put(8, 'WAVE'); put(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, channels, true); v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * channels * bytes, true); v.setUint16(32, channels * bytes, true); v.setUint16(34, bitDepth, true); put(36, 'data'); v.setUint32(40, dataSize, true);
  let o = 44; for (const sample of samples) { const x = clamp(sample); if (bitDepth === 16) { v.setInt16(o, Math.round(x * (x < 0 ? 32768 : 32767)), true); o += 2; } else { const n = Math.round(x * (x < 0 ? 8388608 : 8388607)); v.setUint8(o, n & 255); v.setUint8(o + 1, (n >> 8) & 255); v.setUint8(o + 2, (n >> 16) & 255); o += 3; } }
  return out;
}

/** Decode a PCM16/PCM24 metadata-free RIFF/WAV buffer. */
export function decodeWavPcm(buffer: ArrayBuffer): WavPcm {
  const v = new DataView(buffer); if (v.getUint32(0, false) !== 0x52494646 || v.getUint32(8, false) !== 0x57415645) throw new Error('Invalid RIFF/WAV'); let offset = 12, channels = 1, rate = 44100, bits = 16, dataOffset = -1, dataSize = 0;
  while (offset + 8 <= v.byteLength) { const id = v.getUint32(offset, false), size = v.getUint32(offset + 4, true); if (id === 0x666d7420) { if (v.getUint16(offset + 8, true) !== 1) throw new Error('Only PCM WAV is supported'); channels = v.getUint16(offset + 10, true); rate = v.getUint32(offset + 12, true); bits = v.getUint16(offset + 22, true); } else if (id === 0x64617461) { dataOffset = offset + 8; dataSize = size; break; } offset += 8 + size + (size & 1); }
  if (dataOffset < 0 || (bits !== 16 && bits !== 24)) throw new Error('Missing PCM data'); const bytes = bits / 8, count = Math.floor(dataSize / bytes), samples = new Float32Array(count); for (let i = 0; i < count; i++) { const p = dataOffset + i * bytes; if (bits === 16) samples[i] = v.getInt16(p, true) / 32768; else { let n = v.getUint8(p) | (v.getUint8(p + 1) << 8) | (v.getUint8(p + 2) << 16); if (n & 0x800000) n |= 0xff000000; samples[i] = n / 8388608; } }
  return { samples, sampleRate: rate, channels, bitDepth: bits as 16 | 24 };
}
