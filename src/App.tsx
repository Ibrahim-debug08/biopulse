import { useState } from 'react'
import { ControlPanel } from './components/Controls'
import { HeartPanel } from './components/HeartPanel'
import { MonitorPanel } from './components/Monitor'
import { QuizPanel } from './components/QuizPanel'
import { PauseIcon, PlayIcon, PulseIcon, ResetIcon } from './components/ui'
import { rhythmShort } from './sim/physiology'
import { useSimulation } from './sim/useSimulation'

function formatClock(seconds: number) {
  const total = Math.floor(seconds)
  const minutes = Math.floor(total / 60)
  const secs = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function App() {
  const api = useSimulation()
  const [quizActive, setQuizActive] = useState(false)
  const [sessionKey, setSessionKey] = useState(0)

  const resetAll = () => {
    api.reset()
    setQuizActive(false)
    setSessionKey((key) => key + 1)
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[66px] max-w-[1600px] items-center justify-between gap-4 px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <div className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl border border-crimson/30 bg-gradient-to-br from-crimson/25 to-transparent text-crimson">
              <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,93,111,0.35),transparent_60%)]" />
              <PulseIcon className="relative h-5 w-5" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-slate-50">BioPulse</h1>
                <span className="hidden font-mono text-[8px] uppercase tracking-[0.2em] text-steel sm:inline">
                  v1.0
                </span>
              </div>
              <div className="mt-0.5 hidden text-[9px] uppercase tracking-[0.14em] text-steel sm:block">
                Cardiovascular &amp; electrophysiology simulator
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-6 lg:flex">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-steel">
                {api.running ? 'Simulation live' : 'Simulation paused'}
              </span>
            </div>
            <div className="h-6 w-px bg-line" />
            <div className="flex items-center gap-3">
              <div>
                <div className="font-mono text-[8px] uppercase tracking-widest text-steel">Clinical state</div>
                <div className="mt-0.5 text-[10px] font-medium text-slate-200">
                  {quizActive ? 'Case challenge · masked' : rhythmShort(api.inputs.rhythm)}
                </div>
              </div>
              <div>
                <div className="font-mono text-[8px] uppercase tracking-widest text-steel">Sim clock</div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-200">{formatClock(api.now)}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={api.toggleRun}
              className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-white/[0.03] px-2.5 text-[10px] font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white"
            >
              {api.running ? <PauseIcon className="h-3 w-3" /> : <PlayIcon className="h-3 w-3" />}
              <span className="hidden sm:inline">{api.running ? 'Pause' : 'Resume'}</span>
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-white/[0.03] px-2.5 text-[10px] font-medium text-slate-300 transition-colors hover:border-crimson/40 hover:text-crimson"
            >
              <ResetIcon className="h-3 w-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-4 lg:px-6 lg:py-5">
        <div className="grid grid-cols-1 items-start gap-4 min-[900px]:grid-cols-12">
          <div className="min-w-0 min-[900px]:col-span-12 min-[900px]:col-start-1 min-[900px]:row-start-1 xl:col-span-8">
            <HeartPanel api={api} />
          </div>

          <div className="min-w-0 space-y-4 min-[900px]:col-span-12 min-[900px]:col-start-1 min-[900px]:row-start-2 min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-4 min-[900px]:space-y-0 xl:contents">
            <div className="min-w-0 xl:col-span-4 xl:col-start-9 xl:row-start-1">
              <MonitorPanel api={api} masked={quizActive} />
            </div>
            <div className="min-w-0 xl:col-span-4 xl:col-start-9 xl:row-start-2">
              <ControlPanel api={api} locked={quizActive} />
            </div>
          </div>

          <div className="min-w-0 min-[900px]:col-span-12 min-[900px]:col-start-1 min-[900px]:row-start-3 xl:col-span-8 xl:col-start-1 xl:row-start-2">
            <QuizPanel key={sessionKey} api={api} onActiveChange={setQuizActive} />
          </div>
        </div>

        <footer className="mt-5 flex flex-col gap-2 border-t border-line/60 py-4 text-[9px] leading-relaxed text-steel/80 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl">
            BioPulse is an educational simulation. Waveforms and haemodynamics are synthesised from a
            simplified physiological model and are not intended for clinical decision-making. Always follow
            current resuscitation guidelines and local protocols.
          </p>
          <div className="flex items-center gap-3 font-mono uppercase tracking-widest">
            <span>SVG anatomy</span>
            <span className="h-1 w-1 rounded-full bg-steel/40" />
            <span>60 fps canvas</span>
            <span className="h-1 w-1 rounded-full bg-steel/40" />
            <span>Unit tested</span>
          </div>
        </footer>
      </main>
    </div>
  )
}
