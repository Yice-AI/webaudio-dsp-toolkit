# WebAudio DSP Toolkit

`webaudio-dsp-toolkit` is a zero-runtime-dependency TypeScript library for browser and Node Float32 PCM workflows. The same functions can be used in an `AudioWorklet`, an offline render, or a small Node analysis script.

## API

- `trimZeroCrossing(samples, start, end)` finds the nearest sign transition at each requested boundary and returns a click-free slice.
- `detectBpmAndKey(samples, sampleRate)` combines a short-time energy-envelope autocorrelation tempo estimate with Krumhansl-Schmuckler chroma profiles.
- `normalizeLoudness(samples, targetDb, fadeSamples)` applies peak dBFS gain and cosine fades.
- `applyFiveBandEq(samples, sampleRate, gainsDb)` cascades peaking Biquads at 60 Hz, 230 Hz, 910 Hz, 3.6 kHz, and 14 kHz.
- `encodeWavPcm` and `decodeWavPcm` handle metadata-free PCM16 and PCM24 RIFF/WAV containers.

```js
import { encodeWavPcm, normalizeLoudness } from 'webaudio-dsp-toolkit';
const clean = normalizeLoudness(float32Pcm, -1, 256);
const wav = encodeWavPcm(clean, 44100, 1, 16);
```

The browser reference tools are available at [songcanary.com/audio-cutter](https://songcanary.com/audio-cutter) and [songcanary.com/bpm-and-key-finder](https://songcanary.com/bpm-and-key-finder).

## Development

```bash
npm run build
npm test
npm pack --dry-run
```

Released under the MIT license.
