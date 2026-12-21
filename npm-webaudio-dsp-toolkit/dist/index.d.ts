export interface WavPcm { samples: Float32Array; sampleRate: number; channels: number; bitDepth: 16 | 24 }
export declare function trimZeroCrossing(samples: Float32Array, start?: number, end?: number, searchRadius?: number): Float32Array;
export declare function detectBpmAndKey(samples: Float32Array, sampleRate: number): { bpm: number; key: string; confidence: number };
export declare function normalizeLoudness(samples: Float32Array, targetDb?: number, fadeSamples?: number): Float32Array;
export declare function applyFiveBandEq(samples: Float32Array, sampleRate: number, gainsDb?: number[]): Float32Array;
export declare function encodeWavPcm(samples: Float32Array, sampleRate: number, channels?: number, bitDepth?: 16 | 24): ArrayBuffer;
export declare function decodeWavPcm(buffer: ArrayBuffer): WavPcm;
