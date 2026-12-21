# BPM and key DSP

## Energy envelope and autocorrelation

The short-time energy envelope uses a Hann window of `W` samples and hop `H` samples.

\[e[k] = \frac{1}{W}\sum_{n=0}^{W-1} w[n]x[kH+n]^2,\qquad
w[n] = \frac12\left(1 - \cos\frac{2\pi n}{W-1}\right).\]

For candidate tempo `b` in a bounded range, the lag in envelope frames is

\[\ell_b = \operatorname{round}\left(\frac{60 f_e}{b}\right),\]

where `f_e = sampleRate / H`. The normalized autocorrelation score is

\[r[\ell] = \frac{\sum_k(e[k]-\bar e)(e[k+\ell]-\bar e)}
{\sqrt{\sum_k(e[k]-\bar e)^2\sum_k(e[k+\ell]-\bar e)^2}}.\]

The highest score between 40 and 240 BPM is selected. A short synthetic pulse train is enough to verify that the estimate stays within one BPM.

```js
const envelopeRate = sampleRate / hop
const lag = Math.round((60 * envelopeRate) / candidateBpm)
const score = normalizedCorrelation(envelope, lag)
```

## Krumhansl-Schmuckler profile

For each frame, a 12-bin chroma vector sums squared energy into pitch classes. The vector is normalized and correlated with major and minor key profiles. The highest Pearson correlation gives the tonic and mode.

The major profile is `[6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]`. The minor profile is `[6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]`. Each profile is rotated through all 12 tonics and compared with the measured chroma.

The browser implementation uses an FFT-free zero-crossing frequency estimate for small files and a Goertzel bank for the twelve pitch classes. Analysis is intentionally local and can be repeated on the same PCM without mutation.
