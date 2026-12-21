# Zero-crossing trim

Hard-cutting a non-zero sample introduces a step discontinuity. A playback DAC turns that step into a broadband click. Zero-crossing trim moves each boundary to the nearest sign transition and applies a short cosine ramp around the boundary.

For samples `x[n]`, a crossing between `n - 1` and `n` exists when

\[x[n-1] \le 0 < x[n] \quad\text{or}\quad x[n-1] \ge 0 > x[n].\]

The exact crossing estimate uses linear interpolation.

\[n_0 = n - 1 + \frac{|x[n-1]|}{|x[n-1]| + |x[n]|}.\]

The implementation searches forward from the requested start and backward from the requested end. It then fades the first and last `fadeSamples` with a half-cosine window.

```ts
export function trimZeroCrossing(
  pcm: Float32Array,
  start = 0,
  end = pcm.length,
  fadeSamples = 32,
): { pcm: Float32Array; start: number; end: number } {
  const left = findNextCrossing(pcm, Math.max(1, start))
  const right = findPreviousCrossing(pcm, Math.min(pcm.length - 1, end - 1)) + 1
  const output = pcm.slice(left, Math.max(left, right))
  applyCosineEdge(output, fadeSamples)
  return { pcm: output, start: left, end: right }
}
```

A silent region has no sign transitions. In that case the requested boundary is retained and the edge ramp still prevents a discontinuity. Values remain finite because the interpolation denominator is checked before division.
