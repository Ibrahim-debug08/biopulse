import { useCallback, useEffect, useRef, useState } from 'react'
import { SimulationEngine } from '../sim/engine'
import { cardiacPhaseAt, type CardiacPhase } from '../sim/rhythm'
import { DEFAULT_INPUTS, type SimInputs, type Vitals } from '../sim/types'

export interface SimulationApi {
  engine: SimulationEngine
  inputs: SimInputs
  vitals: Vitals
  now: number
  running: boolean
  phase: CardiacPhase
  update: (patch: Partial<SimInputs>) => void
  replaceInputs: (inputs: SimInputs) => void
  toggleRun: () => void
  reset: () => void
}

export function useSimulation(): SimulationApi {
  const engineRef = useRef<SimulationEngine | null>(null)
  if (!engineRef.current) engineRef.current = new SimulationEngine()
  const engine = engineRef.current

  const [inputs, setInputs] = useState<SimInputs>({ ...DEFAULT_INPUTS })
  const [vitals, setVitals] = useState<Vitals>(engine.vitals)
  const [now, setNow] = useState(0)
  const [running, setRunning] = useState(true)

  useEffect(() => {
    engine.setInputs(inputs)
  }, [engine, inputs])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let accumulator = 0

    const loop = (time: number) => {
      const dt = (time - last) / 1000
      last = time
      engine.tick(dt)
      accumulator += dt
      if (accumulator >= 0.12) {
        accumulator = 0
        setVitals({ ...engine.vitals })
        setNow(engine.now)
        setRunning(engine.running)
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [engine])

  const update = useCallback((patch: Partial<SimInputs>) => {
    setInputs((current) => ({ ...current, ...patch }))
  }, [])

  const replaceInputs = useCallback((next: SimInputs) => {
    setInputs({ ...next })
  }, [])

  const toggleRun = useCallback(() => {
    engine.toggleRun()
    setRunning(engine.running)
  }, [engine])

  const reset = useCallback(() => {
    setInputs({ ...DEFAULT_INPUTS })
    engine.reset(DEFAULT_INPUTS)
    setVitals({ ...engine.vitals })
    setNow(0)
    setRunning(true)
  }, [engine])

  const phase = cardiacPhaseAt(engine.beats, now)

  return {
    engine,
    inputs,
    vitals,
    now,
    running,
    phase,
    update,
    replaceInputs,
    toggleRun,
    reset,
  }
}
