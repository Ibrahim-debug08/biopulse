import type { Rhythm, SimInputs, Vitals } from './types'

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const PR_INTERVAL: Record<Rhythm, number> = {
  nsr: 0.16,
  sinus_tachycardia: 0.14,
  bradycardia: 0.18,
  afib: 0,
  vfib: 0,
  av_block_1: 0.3,
}

/** Effective paced rate (bpm) for the rhythm, before rate modulation. */
function rhythmRate(rhythm: Rhythm, base: number): number {
  switch (rhythm) {
    case 'sinus_tachycardia':
      return clamp(Math.max(base, 128) + (base - 72) * 0.2, 100, 195)
    case 'bradycardia':
      return clamp(base * 0.62, 34, 52)
    case 'afib':
      return clamp(base * 1.18 + 18, 70, 175)
    case 'vfib':
      return 0
    case 'av_block_1':
      return clamp(base * 0.94, 48, 120)
    default:
      return clamp(base, 38, 190)
  }
}

/**
 * Deterministic, load-dependent cardiovascular model. The numbers are tuned
 * to plausible adult physiology, not to a specific patient.
 */
export function computeVitals(inputs: SimInputs): Vitals {
  const { adrenaline, vagal, exercise, bloodLoss, betaBlocker, rhythm } = inputs
  const beta = betaBlocker ? 1 : 0

  const sympathetic = adrenaline * 0.8 + exercise
  const baseRate =
    70 +
    sympathetic * 55 * (betaBlocker ? 0.35 : 1) +
    bloodLoss * 38 -
    vagal * 36 -
    beta * 5

  const hr = rhythmRate(rhythm, clamp(baseRate, 35, 190))
  const rrSec = hr > 0 ? 60 / hr : 0

  const contractility = clamp(
    1 +
      adrenaline * 0.34 +
      exercise * 0.24 -
      bloodLoss * 0.24 -
      beta * 0.14 +
      (rhythm === 'afib' ? 0.04 : 0),
    0.35,
    1.8,
  )

  const preload = clamp(
    (1 - bloodLoss * 0.58) *
      (0.95 + exercise * 0.12) *
      (1 - vagal * 0.04) *
      (rhythm === 'afib' ? 0.9 : 1),
    0.2,
    1.25,
  )

  const afterload = clamp(
    1 + adrenaline * 0.18 + exercise * 0.1 - bloodLoss * 0.28 + beta * 0.04,
    0.55,
    1.5,
  )

  const sv =
    rhythm === 'vfib'
      ? 0
      : clamp((70 * contractility * preload) / afterload, 20, 145)
  const co = (hr * sv) / 1000

  const arrest = rhythm === 'vfib'
  const sbp = arrest
    ? 0
    : clamp(
        118 + adrenaline * 22 + exercise * 30 - bloodLoss * 58 - beta * 8 - (rhythm === 'afib' ? 6 : 0),
        52,
        190,
      )
  const dbp = arrest
    ? 0
    : clamp(
        75 + adrenaline * 10 + exercise * 10 - bloodLoss * 36 - beta * 5 - (rhythm === 'afib' ? 4 : 0),
        30,
        120,
      )
  const map = arrest ? 0 : (sbp + 2 * dbp) / 3

  const spo2 = arrest
    ? 78
    : clamp(
        99 -
          bloodLoss * 20 -
          exercise * 3 -
          (rhythm === 'afib' ? 2 : 0) -
          (rhythm === 'bradycardia' ? 1 : 0) -
          beta,
        55,
        100,
      )

  return {
    rhythm,
    hr,
    sv,
    co,
    sbp,
    dbp,
    map,
    spo2,
    contractility,
    preload,
    afterload,
    rrSec,
    prSec: PR_INTERVAL[rhythm],
  }
}

/** Cardiac output in litres per minute. */
export function cardiacOutput(hr: number, strokeVolumeMl: number) {
  return (hr * strokeVolumeMl) / 1000
}

export function rhythmLabel(rhythm: Rhythm): string {
  const labels: Record<Rhythm, string> = {
    nsr: 'Normal Sinus Rhythm',
    sinus_tachycardia: 'Sinus Tachycardia',
    bradycardia: 'Sinus Bradycardia',
    afib: 'Atrial Fibrillation',
    vfib: 'Ventricular Fibrillation',
    av_block_1: 'First-Degree AV Block',
  }
  return labels[rhythm]
}

export function rhythmShort(rhythm: Rhythm): string {
  const labels: Record<Rhythm, string> = {
    nsr: 'NSR',
    sinus_tachycardia: 'SINUS TACH',
    bradycardia: 'BRADY',
    afib: 'AFIB',
    vfib: 'VFIB',
    av_block_1: '1° AVB',
  }
  return labels[rhythm]
}
