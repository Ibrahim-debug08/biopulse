import { describe, expect, it } from 'vitest'
import { cardiacOutput, computeVitals } from './physiology'
import { DEFAULT_INPUTS, type SimInputs } from './types'

const withInputs = (patch: Partial<SimInputs>) => computeVitals({ ...DEFAULT_INPUTS, ...patch })

describe('cardiac output', () => {
  it('is heart rate × stroke volume in litres per minute', () => {
    expect(cardiacOutput(70, 70)).toBeCloseTo(4.9, 5)
    expect(cardiacOutput(120, 80)).toBeCloseTo(9.6, 5)
  })

  it('uses the computed heart rate and stroke volume exactly', () => {
    const vitals = computeVitals(DEFAULT_INPUTS)
    expect(vitals.co).toBeCloseTo((vitals.hr * vitals.sv) / 1000, 10)
    expect(vitals.co).toBeGreaterThan(4)
    expect(vitals.co).toBeLessThan(6.5)
  })

  it('rises with exercise and sympathetic stimulation', () => {
    const rest = withInputs({})
    const exercise = withInputs({ exercise: 1 })
    const adrenaline = withInputs({ adrenaline: 1 })
    expect(exercise.hr).toBeGreaterThan(rest.hr)
    expect(exercise.co).toBeGreaterThan(rest.co)
    expect(adrenaline.co).toBeGreaterThan(rest.co)
  })

  it('falls with severe blood loss despite compensatory tachycardia', () => {
    const rest = withInputs({})
    const haemorrhage = withInputs({ bloodLoss: 0.8 })
    expect(haemorrhage.hr).toBeGreaterThan(rest.hr)
    expect(haemorrhage.sv).toBeLessThan(rest.sv)
    expect(haemorrhage.co).toBeLessThan(rest.co)
    expect(haemorrhage.map).toBeLessThan(rest.map)
  })

  it('is blunted by beta blockade', () => {
    const unblocked = withInputs({ adrenaline: 1, exercise: 1 })
    const blocked = withInputs({ adrenaline: 1, exercise: 1, betaBlocker: true })
    expect(blocked.hr).toBeLessThan(unblocked.hr)
    expect(blocked.sv).toBeLessThan(unblocked.sv)
    expect(blocked.co).toBeLessThan(unblocked.co)
  })

  it('is zero in ventricular fibrillation', () => {
    const vfib = withInputs({ rhythm: 'vfib' })
    expect(vfib.hr).toBe(0)
    expect(vfib.sv).toBe(0)
    expect(vfib.co).toBe(0)
    expect(vfib.map).toBe(0)
    expect(vfib.spo2).toBeLessThan(90)
  })

  it('reports no PR interval when there is no organised atrial depolarisation', () => {
    expect(withInputs({ rhythm: 'afib' }).prSec).toBe(0)
    expect(withInputs({ rhythm: 'vfib' }).prSec).toBe(0)
    expect(withInputs({ rhythm: 'av_block_1' }).prSec).toBeGreaterThan(0.2)
  })
})
