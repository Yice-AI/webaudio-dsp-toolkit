import test from 'node:test';
import assert from 'node:assert/strict';
import { trimZeroCrossing, detectBpmAndKey, normalizeLoudness, applyFiveBandEq, encodeWavPcm, decodeWavPcm } from '../dist/index.js';

const sine = (n, rate = 48000, hz = 440, amp = 0.5) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin(2 * Math.PI * hz * i / rate));

test('trim returns a copy for full range', () => { const x = sine(100); const y = trimZeroCrossing(x); assert.equal(y.length, 100); assert.notEqual(y, x); });
test('trim clips to nearest crossing', () => { const x = Float32Array.from([-1, -0.2, 0.2, 1, 0.2, -0.2, -1]); const y = trimZeroCrossing(x, 1, 5); assert.deepEqual([...y].map(v => Number(v.toFixed(4))), [0.2, 1, 0.2]); });
test('trim clamps out of range', () => assert.equal(trimZeroCrossing(sine(10), -20, 50).length, 10));
test('normalization reaches requested peak', () => { const y = normalizeLoudness(Float32Array.from([0.25, -0.5, 0.1]), 0, 0); assert.ok(Math.abs(Math.max(...y.map(Math.abs)) - 1) < 1e-6); });
test('normalization preserves silence', () => assert.deepEqual([...normalizeLoudness(new Float32Array(8), -1, 2)], new Array(8).fill(0)));
test('normalization applies a cosine fade', () => { const y = normalizeLoudness(new Float32Array(10).fill(1), 0, 4); assert.equal(y[0], 0); assert.equal(y[9], 0); assert.ok(y[2] > y[1]); });
test('five band EQ keeps length', () => { const x = sine(1024); assert.equal(applyFiveBandEq(x, 48000, [3, -2, 1, 0, 4]).length, x.length); });
test('five band EQ changes an in-band signal', () => { const x = sine(4096, 48000, 60); const y = applyFiveBandEq(x, 48000, [12, 0, 0, 0, 0]); assert.ok(Math.max(...y) > Math.max(...x)); });
test('WAV16 has canonical RIFF header', () => { const b = encodeWavPcm(sine(16), 44100, 1, 16); const v = new DataView(b); assert.equal(v.getUint32(0, false), 0x52494646); assert.equal(v.getUint16(34, true), 16); });
test('WAV16 round trips PCM samples', () => { const x = Float32Array.from([-1, -0.25, 0, 0.5, 1]); const y = decodeWavPcm(encodeWavPcm(x, 48000, 1, 16)); assert.equal(y.sampleRate, 48000); assert.equal(y.bitDepth, 16); assert.equal(y.samples.length, x.length); assert.ok(Math.abs(y.samples[3] - x[3]) < 1 / 32768); });
test('WAV24 round trips PCM samples', () => { const x = Float32Array.from([-0.8, -0.1, 0.2, 0.9]); const y = decodeWavPcm(encodeWavPcm(x, 32000, 2, 24)); assert.equal(y.channels, 2); assert.equal(y.bitDepth, 24); assert.ok(Math.abs(y.samples[2] - x[2]) < 2e-7); });
test('WAV rejects invalid header', () => assert.throws(() => decodeWavPcm(new ArrayBuffer(16)), /Invalid RIFF/));
test('BPM detector finds 120 BPM pulse train', () => { const rate = 8000; const x = new Float32Array(rate * 4); for (let t = 0; t < 4; t += 0.5) { const at = Math.round(t * rate); for (let i = 0; i < 80 && at + i < x.length; i++) x[at + i] = 1 - i / 80; } const out = detectBpmAndKey(x, rate); assert.ok(Math.abs(out.bpm - 120) < 4, `got ${out.bpm}`); });
test('BPM/key detector returns bounded confidence', () => { const out = detectBpmAndKey(sine(8000, 8000, 440), 8000); assert.ok(out.bpm >= 0); assert.match(out.key, /^(C|C#|D|D#|E|F|F#|G|G#|A|A#|B) (major|minor)$/); assert.ok(out.confidence >= 0 && out.confidence <= 1); });
test('detector handles empty PCM', () => assert.deepEqual(detectBpmAndKey(new Float32Array(), 44100), { bpm: 0, key: 'C major', confidence: 0 }));
test('detector handles invalid rate without throwing', () => assert.equal(detectBpmAndKey(sine(20), 0).bpm, 0));
