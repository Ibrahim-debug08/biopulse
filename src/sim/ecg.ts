import type { Beat, Rhythm } from './types'

const gaussian = (x: number, center: number, sigma: number) => {
  const z = (x - center) / sigma
  return Math.exp(-0.5 * z * z)
}

export interface EcgOptions {
  rhythm: Rhythm
  prSec: number
  hr: number
}

/**
 * Coarse ventricular fibrillation: no organized P-QRS-T, just an irregular
 * undulating baseline. Amplitude is normalised to roughly ±0.8.
 */
export function vfibSampleAt(t: number): number {
  const slow = 0.72 + 0.28 * Math.sin(t * 1.7 + 0.4)
  return (
    slow *
    (0.32 * Math.sin(t * 12.9 + 0.2) +
      0.22 * Math.sin(t * 21.7 + 1.4) +
      0.15 * Math.sin(t * 7.3 + 2.1) +
      0.08 * Math.sin(t * 33.1 + 0.9))
  )
}

/**
 * Sums the P, QRS and T contributions of nearby beats. The P wave sits one
 * PR interval before the R peak; the T wave follows ventricular depolarisation.
 */
export function ecgSampleAt(t: number, beats: Beat[], options: EcgOptions): number {
  const { rhythm, prSec, hr } = options
  if (rhythm === 'vfib') return vfibSampleAt(t)

  const rateScale = Math.sqrt(60 / Math.max(35, hr))
  const tPeak = 0.31 * rateScale
  const tSigma = 0.055 * rateScale
  let value = 0.006 * Math.sin(t * 2 * Math.PI * 0.28)

  for (let i = 0; i < beats.length; i += 1) {
    const beat = beats[i]
    const dt = t - beat.t
    if (dt < -Math.max(0.4, prSec + 0.08) || dt > tPeak + tSigma * 4) continue

    if (rhythm !== 'afib') {
      value += 0.14 * gaussian(dt, -prSec, 0.024)
    }

    // Q, R and S remain compact and rate-independent.
    value += -0.075 * gaussian(dt, -0.026, 0.0095)
    value += 1.0 * gaussian(dt, 0, 0.011)
    value += -0.24 * gaussian(dt, 0.029, 0.012)

    const tAmp = rhythm === 'bradycardia' ? 0.3 : 0.25
    value += tAmp * gaussian(dt, tPeak, tSigma)
  }

  if (rhythm === 'afib') {
    // Fibrillatory waves replace organized P waves.
    value +=
      0.032 * Math.sin(t * 2 * Math.PI * 6.7) +
      0.026 * Math.sin(t * 2 * Math.PI * 9.4 + 1.1) +
      0.018 * Math.sin(t * 2 * Math.PI * 4.3 + 2.4)
  }

  return value
}

/**
 * Arterial pressure waveform. Upstroke begins ~160 ms after the R peak
 * (electromechanical delay + pulse transit). A dicrotic notch follows systole.
 */
export function abpSampleAt(
  t: number,
  beats: Beat[],
  sbp: number,
  dbp: number,
  rhythm: Rhythm,
): number {
  if (rhythm === 'vfib') return 0
  let beat: Beat | null = null
  for (let i = beats.length - 1; i >= 0; i -= 1) {
    if (beats[i].t + 0.16 <= t) {
      beat = beats[i]
      break
    }
  }
  if (!beat) return dbp

  const u = Math.min(1, Math.max(0, (t - (beat.t + 0.16)) / (beat.rr * 0.94)))
  if (u >= 1) return dbp

  let normalized: number
  if (u < 0.075) {
    normalized = Math.pow(u / 0.075, 0.7)
  } else {
    const decay = Math.pow(1 - (u - 0.075) / 0.925, 1.45)
    const notch = 0.11 * Math.exp(-Math.pow((u - 0.43) / 0.045, 2))
    normalized = Math.max(0, decay - notch)
  }
  return dbp + (sbp - dbp) * normalized
}

/** Volume-clamp style pulse oximetry plethysmogram, 0–1. */
export function plethSampleAt(t: number, beats: Beat[], rhythm: Rhythm): number {
  if (rhythm === 'vfib') return 0
  let beat: Beat | null = null
  for (let i = beats.length - 1; i >= 0; i -= 1) {
    if (beats[i].t <= t) {
      beat = beats[i]
      break
    }
  }
  if (!beat) return 0
  const u = (t - beat.t) / beat.rr
  if (u < 0.06) return 0
  const x = Math.min(1, (u - 0.06) / 0.86)
  const body = Math.pow(Math.sin(Math.PI * x), 1.35)
  const dicrotic = 0.22 * Math.exp(-Math.pow((x - 0.52) / 0.1, 2))
  return Math.max(0, body - dicrotic)
}
