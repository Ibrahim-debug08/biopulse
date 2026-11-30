import { describe, expect, it } from 'vitest'
import { QUIZ_CASES, caseScore, pickCase } from './quiz'

describe('clinical scoring', () => {
  it('awards 100 for a first-attempt solve', () => {
    expect(caseScore(true, true, false)).toBe(100)
  })

  it('applies a retry penalty', () => {
    expect(caseScore(true, true, true)).toBe(85)
    expect(caseScore(false, true, false)).toBe(60)
  })

  it('never returns a negative score', () => {
    expect(caseScore(false, false, true)).toBe(0)
  })

  it('rotates cases without immediately repeating the previous one', () => {
    const next = pickCase('case-vfib', () => 0)
    expect(next.id).not.toBe('case-vfib')
    expect(QUIZ_CASES).toContain(next)
  })

  it('every case has a valid intervention target', () => {
    for (const quizCase of QUIZ_CASES) {
      expect(['defibrillation', 'cardioversion', 'atropine', 'adenosine', 'supportive']).toContain(
        quizCase.correctIntervention,
      )
    }
  })
})
