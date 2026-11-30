import type { Beat, Rhythm } from './types'

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Time to the next R peak. AFib is deliberately irregular:
 * a 0.62–1.40 multiplier around the mean R-R interval.
 */
export function nextRrSeconds(rhythm: Rhythm, hr: number, rand: () => number): number {
  if (rhythm === 'vfib') return Number.POSITIVE_INFINITY
  const mean = 60 / Math.max(20, hr)
  if (rhythm === 'afib') {
    return Math.min(1.6, Math.max(0.26, mean * (0.62 + rand() * 0.78)))
  }
  return mean
}

/** Deterministic beat plan, useful for both rendering and unit tests. */
export function planBeats(
  rhythm: Rhythm,
  hr: number,
  startAt: number,
  durationSec: number,
  seed = 0x9e3779b9,
): Beat[] {
  if (rhythm === 'vfib' || hr <= 0) return []
  const rand = mulberry32(seed)
  const beats: Beat[] = []
  let t = startAt
  const end = startAt + durationSec
  let guard = 0
  while (t <= end && guard < 4096) {
    const rr = nextRrSeconds(rhythm, hr, rand)
    beats.push({ t, rr })
    t += rr
    guard += 1
  }
  return beats
}

export interface CardiacPhase {
  /** 0 = R peak, 1 = next R peak. */
  phase: number
  sinceBeat: number
  rr: number
  beat: Beat | null
}

export function cardiacPhaseAt(beats: Beat[], now: number): CardiacPhase {
  let beat: Beat | null = null
  for (let i = beats.length - 1; i >= 0; i -= 1) {
    if (beats[i].t <= now) {
      beat = beats[i]
      break
    }
  }
  if (!beat) return { phase: 0.5, sinceBeat: 0, rr: 1, beat: null }
  const since = now - beat.t
  return {
    phase: Math.min(1, Math.max(0, since / beat.rr)),
    sinceBeat: since,
    rr: beat.rr,
    beat,
  }
}

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/** Mitral/tricuspid leaflets are open through diastolic filling. */
export function atrioventricularOpen(phase: number): number {
  return smoothstep(0.42, 0.5, phase) * (1 - smoothstep(0.9, 0.99, phase))
}

/** Aortic/pulmonary leaflets are open during ventricular ejection. */
export function semilunarOpen(phase: number): number {
  return smoothstep(0.04, 0.09, phase) * (1 - smoothstep(0.3, 0.37, phase))
}

/** Respiratory modulation used for vessel-pressure wander and pleth variability. */
export function respiratoryWander(t: number) {
  return Math.sin(t * 2 * Math.PI * 0.22) * 0.5 + Math.sin(t * 2 * Math.PI * 0.07 + 1.3) * 0.5
}
