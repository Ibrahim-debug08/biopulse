import { computeVitals } from './physiology'
import { mulberry32, nextRrSeconds, planBeats } from './rhythm'
import { DEFAULT_INPUTS, type Beat, type SimInputs, type Vitals } from './types'

const PREFILL_SEC = 7
const LOOKAHEAD_SEC = 2.2

export class SimulationEngine {
  inputs: SimInputs
  vitals: Vitals
  now = 0
  running = true
  beats: Beat[] = []
  private nextBeatAt = 0
  private rand = mulberry32(0x51f15e)
  private rhythmSeed = 0x51f15e

  constructor(inputs: SimInputs = DEFAULT_INPUTS) {
    this.inputs = { ...inputs }
    this.vitals = computeVitals(this.inputs)
    this.seedSchedule()
  }

  setInputs(next: SimInputs) {
    const rhythmChanged = next.rhythm !== this.inputs.rhythm
    this.inputs = { ...next }
    this.vitals = computeVitals(this.inputs)
    if (rhythmChanged) {
      this.rhythmSeed = (this.rhythmSeed + 0x9e3779b9) >>> 0
      this.rand = mulberry32(this.rhythmSeed)
      this.seedSchedule()
    }
  }

  reset(inputs: SimInputs = this.inputs) {
    this.inputs = { ...inputs }
    this.vitals = computeVitals(this.inputs)
    this.now = 0
    this.running = true
    this.seedSchedule()
  }

  toggleRun() {
    this.running = !this.running
  }

  private seedSchedule() {
    this.beats = []
    this.nextBeatAt = this.now + 0.4
    if (this.vitals.rhythm === 'vfib' || this.vitals.hr <= 0) return

    this.beats = planBeats(
      this.vitals.rhythm,
      this.vitals.hr,
      this.now - PREFILL_SEC,
      PREFILL_SEC + 0.8,
      this.rhythmSeed,
    )
    const last = this.beats[this.beats.length - 1]
    this.nextBeatAt = last ? last.t + last.rr : this.now + 0.4
  }

  tick(dt: number) {
    if (!this.running) return
    this.now += Math.min(0.1, Math.max(0, dt))
    if (this.vitals.rhythm === 'vfib' || this.vitals.hr <= 0) {
      this.beats = []
      return
    }

    let guard = 0
    while (this.nextBeatAt < this.now + LOOKAHEAD_SEC && guard < 64) {
      const rr = nextRrSeconds(this.vitals.rhythm, this.vitals.hr, this.rand)
      this.beats.push({ t: this.nextBeatAt, rr })
      this.nextBeatAt += rr
      guard += 1
    }

    if (this.beats.length > 80) {
      this.beats = this.beats.filter((beat) => beat.t > this.now - 10)
    }
  }
}
