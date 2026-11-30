export const RHYTHMS = [
  'nsr',
  'sinus_tachycardia',
  'bradycardia',
  'afib',
  'vfib',
  'av_block_1',
] as const

export type Rhythm = (typeof RHYTHMS)[number]

export interface SimInputs {
  adrenaline: number
  vagal: number
  exercise: number
  bloodLoss: number
  betaBlocker: boolean
  rhythm: Rhythm
}

export interface Vitals {
  rhythm: Rhythm
  hr: number
  sv: number
  co: number
  sbp: number
  dbp: number
  map: number
  spo2: number
  contractility: number
  preload: number
  afterload: number
  rrSec: number
  prSec: number
}

export interface Beat {
  /** R-peak time on the simulation clock, in seconds. */
  t: number
  /** R-R interval for this beat, in seconds. */
  rr: number
}

export const DEFAULT_INPUTS: SimInputs = {
  adrenaline: 0,
  vagal: 0,
  exercise: 0,
  bloodLoss: 0,
  betaBlocker: false,
  rhythm: 'nsr',
}
