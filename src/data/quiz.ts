import type { Rhythm } from '../sim/types'

export type InterventionId =
  | 'defibrillation'
  | 'cardioversion'
  | 'atropine'
  | 'adenosine'
  | 'supportive'

export interface Intervention {
  id: InterventionId
  label: string
  detail: string
}

export const INTERVENTIONS: Intervention[] = [
  {
    id: 'defibrillation',
    label: 'Defibrillation',
    detail: 'Unsynchronised high-energy shock',
  },
  {
    id: 'cardioversion',
    label: 'Synchronised cardioversion',
    detail: 'R-wave-synchronised shock',
  },
  {
    id: 'atropine',
    label: 'Atropine IV',
    detail: 'Antimuscarinic vagolytic',
  },
  {
    id: 'adenosine',
    label: 'Adenosine IV',
    detail: 'Transient AV nodal block',
  },
  {
    id: 'supportive',
    label: 'Treat cause / monitor',
    detail: 'Supportive, not electrical',
  },
]

export interface DiagnosisOption {
  id: Rhythm
  label: string
}

export const DIAGNOSIS_OPTIONS: DiagnosisOption[] = [
  { id: 'nsr', label: 'Normal sinus rhythm' },
  { id: 'sinus_tachycardia', label: 'Sinus tachycardia' },
  { id: 'bradycardia', label: 'Sinus bradycardia' },
  { id: 'afib', label: 'Atrial fibrillation' },
  { id: 'vfib', label: 'Ventricular fibrillation' },
  { id: 'av_block_1', label: 'First-degree AV block' },
]

export interface QuizCase {
  id: string
  title: string
  vignette: string
  handoff: string
  rhythm: Rhythm
  correctIntervention: InterventionId
  dxFeedback: string
  interventionFeedback: string
  pearl: string
}

export const QUIZ_CASES: QuizCase[] = [
  {
    id: 'case-nsr',
    title: 'Annual screening',
    vignette:
      'A 26-year-old endurance runner attends a pre-participation screen. He is asymptomatic, well perfused and has a regular pulse at 60 bpm.',
    handoff: 'Resting 12-lead shows a P wave before every narrow QRS.',
    rhythm: 'nsr',
    correctIntervention: 'supportive',
    dxFeedback:
      'Correct. Every QRS is preceded by a normal P wave, the rhythm is regular at 60 bpm and the PR interval is normal. This is normal sinus rhythm, appropriate for a trained athlete.',
    interventionFeedback:
      'No intervention is required. Reassure, document the ECG and continue routine follow-up. Electrical or pharmacological treatment would harm a physiological resting bradycardia.',
    pearl: 'An asymptomatic sinus rate of 50–60 bpm is common in endurance athletes; treat the patient, not the monitor.',
  },
  {
    id: 'case-sinus-tach',
    title: 'Febrile tachycardia',
    vignette:
      'A 34-year-old is admitted with a temperature of 39.1 °C, rigors and mild dehydration. Pulse is regular at 128 bpm; extremities are warm and capillary refill is normal.',
    handoff: 'ECG demonstrates a P wave before each QRS with a normal PR interval.',
    rhythm: 'sinus_tachycardia',
    correctIntervention: 'supportive',
    dxFeedback:
      'Correct. P waves are present with a 1:1 relationship to narrow QRS complexes; the rate rises smoothly above 100 bpm. This is sinus tachycardia, not a primary arrhythmia.',
    interventionFeedback:
      'Treat the driver: antipyretics, fluids and sepsis work-up. Sinus tachycardia is a compensatory response; rate-slowing drugs or cardioversion can remove an important physiological reserve.',
    pearl: 'A maximal heart rate near 220 minus age helps distinguish sinus tachycardia from an SVT, but P-wave morphology and onset/offset are more reliable.',
  },
  {
    id: 'case-brady',
    title: 'Collapse on the ward',
    vignette:
      'A 72-year-old on metoprolol for hypertension becomes dizzy and hypotensive (BP 84/48). The monitor shows a regular rhythm at 42 bpm with preserved P waves.',
    handoff: 'Every P wave conducts, but the rate is inappropriately slow for the clinical picture.',
    rhythm: 'bradycardia',
    correctIntervention: 'atropine',
    dxFeedback:
      'Correct. Regular P waves precede each QRS at a rate below 60 bpm. This is sinus bradycardia, here symptomatic and likely worsened by beta blockade.',
    interventionFeedback:
      'Atropine 0.5–1 mg IV is first-line for symptomatic sinus bradycardia. It blocks vagal tone, increases the sinus rate and buys time while the precipitant is addressed. Pacing is used if atropine fails.',
    pearl: 'Atropine is ineffective in high-grade infranodal block; do not delay transcutaneous pacing in an unstable patient.',
  },
  {
    id: 'case-afib',
    title: 'Palpitations and hypotension',
    vignette:
      'A 68-year-old presents with sudden palpitations. The pulse is irregularly irregular at 138 bpm and blood pressure is 88/54. She is clammy with cool peripheries.',
    handoff: 'No organised P waves are visible; the QRS complexes are narrow but unevenly spaced.',
    rhythm: 'afib',
    correctIntervention: 'cardioversion',
    dxFeedback:
      'Correct. Irregularly irregular R-R intervals with absent P waves and a narrow QRS define atrial fibrillation. The variable baseline represents fibrillatory activity.',
    interventionFeedback:
      'This patient is haemodynamically unstable (hypotension, poor perfusion), so urgent synchronised cardioversion is indicated. In a stable patient, rate control or anticoagulation planning would come first.',
    pearl: 'Adenosine does not convert atrial fibrillation; it may transiently slow the ventricular rate but is not definitive therapy.',
  },
  {
    id: 'case-vfib',
    title: 'Cardiac arrest',
    vignette:
      'A 58-year-old collapses in the emergency department. He is unresponsive, apnoeic and has no palpable pulse. CPR is in progress.',
    handoff: 'The monitor shows a chaotic, wide undulating trace without identifiable QRS complexes.',
    rhythm: 'vfib',
    correctIntervention: 'defibrillation',
    dxFeedback:
      'Correct. Chaotic wide waveforms without organised QRS complexes, combined with pulselessness, indicate ventricular fibrillation — a shockable cardiac arrest rhythm.',
    interventionFeedback:
      'Immediate unsynchronised defibrillation plus high-quality CPR is the only effective treatment. Synchronisation is impossible because there is no organised R wave.',
    pearl: 'The earlier the shock for VF, the greater the survival. Defibrillation should not be delayed for drugs or intubation.',
  },
  {
    id: 'case-avb1',
    title: 'Routine pre-operative ECG',
    vignette:
      'A 61-year-old for elective surgery is asymptomatic with a regular pulse of 64 bpm. His ECG reveals a PR interval of 300 ms, with every P wave followed by a QRS.',
    handoff: 'The PR interval is fixed and prolonged; no beats are dropped.',
    rhythm: 'av_block_1',
    correctIntervention: 'supportive',
    dxFeedback:
      'Correct. A PR interval greater than 200 ms with 1:1 AV conduction is first-degree AV block. It is often benign and does not itself require pacing.',
    interventionFeedback:
      'No acute treatment is indicated. Review medications that slow AV conduction, document the finding and monitor if new. Pacemaker therapy is reserved for symptomatic high-grade block.',
    pearl: 'First-degree AV block can progress over decades; the PR interval and symptoms guide follow-up, not the isolated number.',
  },
]

export function pickCase(previousId?: string, rand: () => number = Math.random): QuizCase {
  const pool = QUIZ_CASES.filter((item) => item.id !== previousId)
  return pool[Math.floor(rand() * pool.length)]
}

export function caseScore(
  diagnosisCorrect: boolean,
  interventionCorrect: boolean,
  usedRetry: boolean,
): number {
  const base = diagnosisCorrect ? 40 : 0
  const treatment = interventionCorrect ? 60 : 0
  return Math.max(0, base + treatment - (usedRetry ? 15 : 0))
}
