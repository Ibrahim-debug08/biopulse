import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  DIAGNOSIS_OPTIONS,
  INTERVENTIONS,
  caseScore,
  pickCase,
  type InterventionId,
  type QuizCase,
} from '../data/quiz'
import type { Rhythm } from '../sim/types'
import type { SimulationApi } from '../sim/useSimulation'
import { AlertIcon, ArrowIcon, BookIcon, CheckIcon, CloseIcon, Eyebrow, Panel } from './ui'

type Stage = 'idle' | 'diagnose' | 'intervene' | 'complete'

interface GameState {
  quizCase: QuizCase | null
  stage: Stage
  dxPick: Rhythm | null
  dxCorrect: boolean | null
  txPick: InterventionId | null
  txCorrect: boolean | null
  retried: boolean
  score: number
  solved: number
  attempts: number
}

const INITIAL: GameState = {
  quizCase: null,
  stage: 'idle',
  dxPick: null,
  dxCorrect: null,
  txPick: null,
  txCorrect: null,
  retried: false,
  score: 0,
  solved: 0,
  attempts: 0,
}

function Feedback({
  tone,
  title,
  children,
}: {
  tone: 'good' | 'bad' | 'info'
  title: string
  children: ReactNode
}) {
  const styles =
    tone === 'good'
      ? 'border-mint/30 bg-mint/[0.07] text-mint'
      : tone === 'bad'
        ? 'border-crimson/30 bg-crimson/[0.07] text-crimson'
        : 'border-sky/25 bg-sky/[0.06] text-sky'
  return (
    <div className={`rounded-lg border px-3 py-2.5 ${styles}`}>
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]">
        {tone === 'good' ? <CheckIcon className="h-3.5 w-3.5" /> : <AlertIcon className="h-3.5 w-3.5" />}
        {title}
      </div>
      <div className="mt-1 text-[10.5px] leading-relaxed text-slate-300">{children}</div>
    </div>
  )
}

export function QuizPanel({
  api,
  onActiveChange,
}: {
  api: SimulationApi
  onActiveChange: (active: boolean) => void
}) {
  const [game, setGame] = useState<GameState>(INITIAL)

  const startCase = () => {
    const next = pickCase(game.quizCase?.id)
    setGame((current) => ({
      ...current,
      quizCase: next,
      stage: 'diagnose',
      dxPick: null,
      dxCorrect: null,
      txPick: null,
      txCorrect: null,
      retried: false,
      attempts: current.attempts + 1,
    }))
    api.update({ rhythm: next.rhythm })
    onActiveChange(true)
  }

  const endSession = () => {
    api.update({ rhythm: 'nsr' })
    onActiveChange(false)
    setGame(INITIAL)
  }

  const chooseDiagnosis = (rhythm: Rhythm) => {
    if (!game.quizCase || game.stage !== 'diagnose') return
    const correct = rhythm === game.quizCase.rhythm
    if (correct) {
      setGame((current) => ({
        ...current,
        dxPick: rhythm,
        dxCorrect: true,
        stage: 'intervene',
      }))
    } else {
      setGame((current) => ({
        ...current,
        dxPick: rhythm,
        dxCorrect: false,
        retried: true,
      }))
    }
  }

  const chooseIntervention = (id: InterventionId) => {
    if (!game.quizCase || game.stage !== 'intervene') return
    const correct = id === game.quizCase.correctIntervention
    if (correct) {
      const gained = caseScore(true, true, game.retried)
      setGame((current) => ({
        ...current,
        txPick: id,
        txCorrect: true,
        stage: 'complete',
        score: current.score + gained,
        solved: current.solved + 1,
      }))
    } else {
      setGame((current) => ({
        ...current,
        txPick: id,
        txCorrect: false,
        retried: true,
      }))
    }
  }

  const quizCase = game.quizCase
  const active = game.stage !== 'idle' && quizCase !== null

  return (
    <Panel className={`overflow-hidden ${active ? 'border-amber/20' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-amber/25 bg-amber/10 text-amber">
            <BookIcon className="h-4 w-4" />
          </span>
          <div>
            <Eyebrow>Clinical case challenge</Eyebrow>
            <div className="mt-0.5 text-[11px] text-steel">
              Read the tracing · diagnose · choose the intervention
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 font-mono text-[10px]">
          <div>
            <span className="text-steel">SCORE </span>
            <span className="text-slate-100">{game.score}</span>
          </div>
          <div>
            <span className="text-steel">SOLVED </span>
            <span className="text-slate-100">
              {game.solved}/{game.attempts}
            </span>
          </div>
          {active ? (
            <button
              type="button"
              onClick={endSession}
              className="flex items-center gap-1 rounded border border-line px-2 py-1 text-[9px] uppercase tracking-wider text-steel transition-colors hover:border-crimson/40 hover:text-crimson"
            >
              <CloseIcon className="h-3 w-3" /> Exit
            </button>
          ) : null}
        </div>
      </div>

      {game.stage === 'idle' || !quizCase ? (
        <div className="grid gap-4 px-4 py-4 min-[900px]:grid-cols-[1.2fr_1fr]">
          <div>
            <h3 className="text-[15px] font-semibold text-slate-100">Diagnose the hidden rhythm.</h3>
            <p className="mt-1.5 max-w-xl text-[11px] leading-relaxed text-mist">
              A random case loads into the live monitor with the rhythm label masked. Use rate, regularity,
              P waves, PR interval and QRS width. Correct diagnosis unlocks the intervention decision.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded border border-line bg-ink/40 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-steel">
                40 pts diagnosis
              </span>
              <span className="rounded border border-line bg-ink/40 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-steel">
                60 pts intervention
              </span>
              <span className="rounded border border-line bg-ink/40 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-steel">
                −15 retry penalty
              </span>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-3 rounded-lg border border-line/80 bg-ink/30 px-3 py-3">
            <div className="flex gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
              <p className="text-[10px] leading-relaxed text-steel">
                Six rhythms. Five interventions. One live patient. The simulator remains fully interactive
                during the challenge.
              </p>
            </div>
            <button
              type="button"
              onClick={startCase}
              className="group flex items-center justify-between rounded-md border border-mint/30 bg-mint/10 px-3 py-2 text-[11px] font-semibold text-mint transition-colors hover:bg-mint/15"
            >
              Start clinical challenge
              <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-line/70 pt-3 sm:grid-cols-4 lg:col-span-2">
            {[
              ['Rate', '60–100 bpm', 'tachy or brady?'],
              ['Regularity', 'R–R constant?', 'irregularly irregular?'],
              ['P waves', '1 before each QRS', 'absent / fibrillatory?'],
              ['Intervals', 'PR 120–200 ms', 'QRS < 120 ms?'],
            ].map(([label, value, question]) => (
              <div key={label} className="rounded-md border border-line/60 bg-ink/25 px-2.5 py-2">
                <div className="font-mono text-[8px] uppercase tracking-widest text-mint/80">{label}</div>
                <div className="mt-1 font-mono text-[9.5px] text-slate-200">{value}</div>
                <div className="mt-0.5 text-[8.5px] text-steel">{question}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-0 min-[900px]:grid-cols-[1fr_1.1fr]">
          <div className="border-b border-line/80 px-4 py-4 lg:border-b-0 lg:border-r">
            <div className="flex items-center gap-2">
              <span className="rounded border border-amber/30 bg-amber/10 px-2 py-0.5 font-mono text-[8px] uppercase tracking-widest text-amber">
                Case {String(game.attempts).padStart(2, '0')}
              </span>
              <span className="text-[11px] font-medium text-slate-200">{quizCase.title}</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-mist">{quizCase.vignette}</p>
            <div className="mt-2.5 rounded-md border border-line/70 bg-ink/40 px-3 py-2">
              <div className="text-[8px] uppercase tracking-[0.14em] text-steel">Monitor / handoff</div>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-300">{quizCase.handoff}</p>
            </div>

            {game.dxCorrect ? (
              <div className="mt-3">
                <div className="text-[8px] uppercase tracking-[0.14em] text-steel">Working diagnosis</div>
                <div className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold text-mint">
                  <CheckIcon className="h-4 w-4" />
                  {DIAGNOSIS_OPTIONS.find((option) => option.id === quizCase.rhythm)?.label}
                </div>
              </div>
            ) : null}

            {game.txCorrect && game.stage === 'complete' ? (
              <div className="mt-3 space-y-2">
                <Feedback tone="good" title="Case complete">
                  {quizCase.interventionFeedback}
                </Feedback>
                <div className="rounded-md border border-gold/25 bg-gold/[0.06] px-3 py-2">
                  <div className="font-mono text-[8px] uppercase tracking-widest text-gold">Clinical pearl</div>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-300">{quizCase.pearl}</p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="px-4 py-4">
            {game.stage === 'diagnose' ? (
              <>
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-semibold text-slate-200">1 · What is the rhythm?</div>
                  <span className="font-mono text-[8px] uppercase tracking-widest text-steel">
                    ECG unmasked after answer
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {DIAGNOSIS_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => chooseDiagnosis(option.id)}
                      className={`rounded-md border px-2.5 py-2 text-left text-[10px] transition-colors ${
                        game.dxPick === option.id && game.dxCorrect === false
                          ? 'border-crimson/40 bg-crimson/10 text-crimson'
                          : 'border-line/80 bg-ink/30 text-slate-300 hover:border-mint/30 hover:bg-mint/[0.05] hover:text-mint'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                {game.dxCorrect === false ? (
                  <div className="mt-2.5">
                    <Feedback tone="bad" title="Not this rhythm">
                      Re-examine the R-R regularity, the presence of P waves, the PR interval and the QRS
                      width. Try again — this attempt adds a retry penalty.
                    </Feedback>
                  </div>
                ) : (
                  <p className="mt-2.5 text-[9px] leading-relaxed text-steel">
                    Click an option to commit. The live monitor keeps running — use the tracing, not the label.
                  </p>
                )}
              </>
            ) : null}

            {game.stage === 'intervene' ? (
              <>
                <Feedback tone="good" title="Diagnosis correct">
                  {quizCase.dxFeedback}
                </Feedback>
                <div className="mt-3 flex items-center justify-between">
                  <div className="text-[11px] font-semibold text-slate-200">2 · Immediate management?</div>
                  <span className="font-mono text-[8px] uppercase tracking-widest text-steel">5 options</span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {INTERVENTIONS.map((intervention) => (
                    <button
                      key={intervention.id}
                      type="button"
                      onClick={() => chooseIntervention(intervention.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
                        game.txPick === intervention.id && game.txCorrect === false
                          ? 'border-crimson/40 bg-crimson/10'
                          : 'border-line/80 bg-ink/30 hover:border-mint/30 hover:bg-mint/[0.05]'
                      }`}
                    >
                      <span>
                        <span className="block text-[10px] font-medium text-slate-200">
                          {intervention.label}
                        </span>
                        <span className="mt-0.5 block text-[8.5px] text-steel">{intervention.detail}</span>
                      </span>
                      <ArrowIcon className="h-3.5 w-3.5 shrink-0 text-steel" />
                    </button>
                  ))}
                </div>
                {game.txCorrect === false ? (
                  <div className="mt-2.5">
                    <Feedback tone="bad" title="Not the right next step">
                      Reassess stability, the rhythm mechanism and whether the patient has a pulse. This is a
                      shockable or non-shockable problem? Try again.
                    </Feedback>
                  </div>
                ) : null}
              </>
            ) : null}

            {game.stage === 'complete' ? (
              <div className="flex h-full flex-col">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-mint/30 bg-mint/10 text-mint">
                    <CheckIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[12px] font-semibold text-mint">Case closed</div>
                    <div className="text-[9px] text-steel">
                      {game.retried ? 'Solved with a retry · 85 pts' : 'First-attempt correct · 100 pts'}
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-md border border-line/70 bg-ink/40 px-3 py-2">
                  <div className="font-mono text-[8px] uppercase tracking-widest text-steel">Correct intervention</div>
                  <p className="mt-1 text-[10.5px] text-slate-200">
                    {INTERVENTIONS.find((item) => item.id === quizCase.correctIntervention)?.label}
                  </p>
                </div>

                <p className="mt-3 text-[10px] leading-relaxed text-mist">
                  Total score <span className="font-mono text-slate-100">{game.score}</span> · cases solved{' '}
                  <span className="font-mono text-slate-100">{game.solved}</span>. Next case will load a new
                  rhythm into the monitor.
                </p>

                <div className="mt-auto flex gap-2 pt-4">
                  <button
                    type="button"
                    onClick={startCase}
                    className="flex flex-1 items-center justify-center gap-2 rounded-md border border-mint/30 bg-mint/10 px-3 py-2 text-[10.5px] font-semibold text-mint transition-colors hover:bg-mint/15"
                  >
                    Next case <ArrowIcon className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={endSession}
                    className="rounded-md border border-line px-3 py-2 text-[10px] text-steel transition-colors hover:text-slate-100"
                  >
                    End session
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </Panel>
  )
}
