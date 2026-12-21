# Browser audio DSP notes

These notes describe deterministic operations on mono or interleaved `Float32` PCM. The same equations can run in an `OfflineAudioContext`, a Web Worker, or a Node.js process that supplies typed arrays.

## Data model

A sample value is a signed floating-point number in `[-1, 1]`. For interleaved stereo, sample `i` in channel `c` is stored at `pcm[i * channels + c]`. Functions that need a single energy envelope first average channels, preserving the original sample rate.

```js
const mono = new Float32Array(frameCount)
for (let frame = 0; frame < frameCount; frame += 1) {
  let sum = 0
  for (let channel = 0; channel < channels; channel += 1) {
    sum += pcm[frame * channels + channel]
  }
  mono[frame] = sum / channels
}
```

## Determinism and locality

No network request is required for analysis. A caller owns the input buffer and receives a new typed array or a small result object. WAV encoding writes only the RIFF header and `data` chunk, so a decoder can process the output without metadata side effects.

The package API and browser benchmark use the same concepts. See the individual pages for formulas, numerical bounds, and implementation examples, or verify behavior interactively in the zero-upload browser implementations for [zero-crossing WAV audio cutting](https://songcanary.com/audio-cutter) and [autocorrelation BPM and musical key detection](https://songcanary.com/bpm-and-key-finder) on SongCanary.
