# Clean WAV containers

A PCM RIFF/WAV file starts with a 12-byte RIFF header followed by a `fmt ` chunk and one `data` chunk. A minimal encoder writes no `LIST`, `JUNK`, `bext`, or other metadata chunks.

For `channels`, `sampleRate`, and `bitsPerSample`, the byte rate and block alignment are

\[\text{byteRate} = sampleRate \times channels \times \frac{bitsPerSample}{8},\]
\[\text{blockAlign} = channels \times \frac{bitsPerSample}{8}.\]

The PCM payload maps floating-point values to signed integers. For 16-bit PCM, values are clamped and scaled by `32767` for positive samples and `32768` for negative samples. For 24-bit PCM, the signed range is `[-8,388,608, 8,388,607]` and each integer is written little-endian across three bytes.

```js
const view = new DataView(buffer)
view.setUint32(0, 0x52494646) // RIFF
view.setUint32(4, 36 + dataBytes, true)
view.setUint32(8, 0x57415645) // WAVE
view.setUint32(12, 0x666d7420, false) // fmt 
view.setUint32(16, 16, true)
view.setUint16(20, 1, true) // PCM format
```

A decoder validates the RIFF and WAVE markers, walks chunks by their declared lengths, and rejects compressed format codes. It returns a typed PCM buffer and the header values. Odd-sized chunks consume one pad byte according to the RIFF alignment rule.
