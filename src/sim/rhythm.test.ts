import { describe, expect, it } from 'vitest'
import { ecgSampleAt, vfibSampleAt } from './ecg'
import {
  atrioventricularOpen,
  cardiacPhaseAt,
  nextRrSeconds,
  planBeats,
  semilunarOpen,
} from './rhythm'

const approx = (actual: number, expected: number, tolerance = 0.02) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)

describe('rhythm timing', () => {
  it('plans regular sinus beats at 60 / HR seconds', () => {
    const beats = planBeats('nsr', 60, 0, 10)
    expect(beats.length).toBeGreaterThan(8)
    for (let i = 1; i < beats.length; i += 1) {
      approx(beats[i].t - beats[i - 1].t, 1, 1e-9)
    }
  })

  it('speeds up in sinus tachycardia and slows in bradycardia', () => {
    const normal = planBeats('nsr', 70, 0, 6)
    const tachy = planBeats('sinus_tachycardia', 150, 0, 6)
    const brady = planBeats('bradycardia', 45, 0, 6)
    const meanRr = (beats: typeof normal) =>
      (beats[beats.length - 1].t - beats[0].t) / (beats.length - 1)

    expect(meanRr(tachy)).toBeLessThan(meanRr(normal))
    expect(meanRr(brady)).toBeGreaterThan(meanRr(normal))
    approx(meanRr(tachy), 60 / 150)
    approx(meanRr(brady), 60 / 45)
  })

  it('makes atrial fibrillation irregular but deterministic', () => {
    const first = planBeats('afib', 110, 0, 20, 42)
    const second = planBeats('afib', 110, 0, 20, 42)
    expect(first.map((beat) => beat.rr)).toEqual(second.map((beat) => beat.rr))

    const unique = new Set(first.map((beat) => beat.rr.toFixed(4)))
    expect(unique.size).toBeGreaterThan(5)
    for (const beat of first) {
      expect(beat.rr).toBeGreaterThanOrEqual(0.26)
      expect(beat.rr).toBeLessThanOrEqual(1.6)
    }
  })

  it('does not generate organised beats in ventricular fibrillation', () => {
    expect(planBeats('vfib', 0, 0, 20)).toHaveLength(0)
    expect(nextRrSeconds('vfib', 0, () => 0.5)).toBe(Number.POSITIVE_INFINITY)
  })

  it('finds the current R-peak phase correctly', () => {
    const beats = planBeats('nsr', 60, 0, 5)
    const phase = cardiacPhaseAt(beats, 2.25)
    expect(phase.beat?.t).toBe(2)
    expect(phase.phase).toBeCloseTo(0.25, 5)
    expect(phase.rr).toBeCloseTo(1, 5)
  })
})

describe('valve timing', () => {
  it('keeps AV valves closed in systole and open in diastole', () => {
    expect(atrioventricularOpen(0.2)).toBe(0)
    expect(atrioventricularOpen(0.75)).toBeGreaterThan(0.9)
  })

  it('keeps semilunar valves open only during ejection', () => {
    expect(semilunarOpen(0)).toBe(0)
    expect(semilunarOpen(0.15)).toBeGreaterThan(0.9)
    expect(semilunarOpen(0.5)).toBe(0)
  })
})

describe('ECG synthesis', () => {
  const beats = planBeats('nsr', 60, 0, 5)
  const nsr = { rhythm: 'nsr' as const, prSec: 0.16, hr: 60 }
  const avBlock = { rhythm: 'av_block_1' as const, prSec: 0.3, hr: 60 }
  const afib = { rhythm: 'afib' as const, prSec: 0, hr: 110 }

  it('places a tall R wave at each beat time', () => {
    expect(ecgSampleAt(2, beats, nsr)).toBeGreaterThan(0.9)
    expect(ecgSampleAt(3.5, beats, nsr)).toBeLessThan(0.4)
  })

  it('shows a P wave before the QRS in sinus rhythm', () => {
    expect(ecgSampleAt(2 - 0.16, beats, nsr)).toBeGreaterThan(0.08)
  })

  it('delays the P wave in first-degree AV block', () => {
    const normalP = ecgSampleAt(2 - 0.16, beats, nsr)
    const blockedP = ecgSampleAt(2 - 0.3, beats, avBlock)
    expect(blockedP).toBeGreaterThan(0.08)
    expect(blockedP).toBeGreaterThan(normalP)
    expect(ecgSampleAt(2 - 0.16, beats, avBlock)).toBeLessThan(0.08)
  })

  it('removes organised P waves in atrial fibrillation', () => {
    expect(Math.abs(ecgSampleAt(2 - 0.16, beats, afib))).toBeLessThan(0.07)
  })

  it('produces chaotic, bounded VFib activity', () => {
    const values = Array.from({ length: 400 }, (_, index) => vfibSampleAt(index * 0.01))
    expect(Math.max(...values)).toBeLessThan(1)
    expect(Math.min(...values)).toBeGreaterThan(-1)
    expect(Math.max(...values)).toBeGreaterThan(0.35)
    expect(vfibSampleAt(1.234)).not.toBe(vfibSampleAt(1.5))
  })
})
