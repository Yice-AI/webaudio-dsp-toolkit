# WebAudio DSP Toolkit

`Yice-AI/webaudio-dsp-toolkit` is a zero-dependency browser and Node WebAudio PCM DSP toolkit. It includes zero-crossing WAV trim, BPM and musical key detection, a five-band biquad EQ, loudness normalization, and deterministic PCM16/PCM24 WAV containers.

## Package

The complete npm package source, build output, and tests are in [`npm-webaudio-dsp-toolkit/`](npm-webaudio-dsp-toolkit/).

```bash
cd npm-webaudio-dsp-toolkit
npm install
npm run build
npm test
```

## Interactive benchmark

The browser benchmark is published at [GitHub Pages](https://yice-ai.github.io/webaudio-dsp-toolkit/) and mirrored in [`site_demo/`](site_demo/). It runs locally in the browser and links to the SongCanary audio tools at [songcanary.com/audio-cutter](https://songcanary.com/audio-cutter).

## Documentation

Technical notes are in [`docs/`](docs/) and are configured for Read the Docs with [`mkdocs.yml`](mkdocs.yml).

Released under the MIT license.
