import type { CSSProperties } from 'react'
import { RHYTHMS, type Rhythm } from '../sim/types'
import { rhythmLabel, rhythmShort } from '../sim/physiology'
import type { SimulationApi } from '../sim/useSimulation'
import { Eyebrow, Panel } from './ui'

const RHYTHM_COLORS: Record<Rhythm, string> = {
  nsr: '#5df2b8',
  sinus_tachycardia: '#ffb057',
  bradycardia: '#58c8f5',
  afib: '#f3c969',
  vfib: '#ff5d6f',
  av_block_1: '#9bb8ff',
}

const RHYTHM_COPY: Record<Rhythm, string> = {
  nsr: 'SA node paces at 60–100 bpm with 1:1 AV conduction.',
  sinus_tachycardia: 'Sinus node fires >100 bpm; P waves remain present.',
  bradycardia: 'Sinus rate <60 bpm; often vagal or drug-mediated.',
  afib: 'Irregularly irregular, no P waves, variable AV conduction.',
  vfib: 'Chaotic ventricular activity — no organised output or pulse.',
  av_block_1: 'Every P conducts, but the PR interval exceeds 200 ms.',
}

function Slider({
  label,
  value,
  display,
  color,
  onChange,
  leftHint,
  rightHint,
}: {
  label: string
  value: number
  display: string
  color: string
  onChange: (value: number) => void
  leftHint: string
  rightHint: string
}) {
  const pct = Math.round(value * 100)
  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-300">{label}</span>
        <span className="font-mono text-[11px] font-semibold" style={{ color }}>
          {display}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        className="physio-range mt-2 w-full"
        style={
          {
            '--range-fill': color,
            background: `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, #1d2a38 ${pct}%, #1d2a38 100%)`,
          } as CSSProperties
        }
        aria-label={label}
      />
      <div className="mt-1 flex justify-between text-[8px] uppercase tracking-wider text-steel/70">
        <span>{leftHint}</span>
        <span>{rightHint}</span>
      </div>
    </label>
  )
}

export function ControlPanel({ api, locked }: { api: SimulationApi; locked: boolean }) {
  const { inputs, update } = api

  return (
    <Panel className="overflow-hidden">
      <div className="flex items-start justify-between border-b border-line/80 px-4 py-3">
        <div>
          <Eyebrow>Physiology control deck</Eyebrow>
          <div className="mt-0.5 text-[11px] text-steel">Autonomic, volumetric and pharmacological load</div>
        </div>
        <div className="rounded border border-line bg-ink/60 px-2 py-1 font-mono text-[9px] uppercase tracking-widest text-mint">
          Live
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-4 px-4 py-4">
        <Slider
          label="Adrenaline / sympathetic tone"
          value={inputs.adrenaline}
          display={`${Math.round(inputs.adrenaline * 100)}%`}
          color="#ff7a86"
          onChange={(adrenaline) => update({ adrenaline })}
          leftHint="rest"
          rightHint="max"
        />
        <Slider
          label="Vagal stimulation"
          value={inputs.vagal}
          display={`${Math.round(inputs.vagal * 100)}%`}
          color="#59c9f6"
          onChange={(vagal) => update({ vagal })}
          leftHint="none"
          rightHint="strong"
        />
        <Slider
          label="Exercise intensity"
          value={inputs.exercise}
          display={`${Math.round(inputs.exercise * 100)}%`}
          color="#ffb257"
          onChange={(exercise) => update({ exercise })}
          leftHint="sedentary"
          rightHint="max"
        />
        <Slider
          label="Blood volume loss"
          value={inputs.bloodLoss}
          display={`${Math.round(inputs.bloodLoss * 100)}%`}
          color="#e15d72"
          onChange={(bloodLoss) => update({ bloodLoss })}
          leftHint="euvolemic"
          rightHint="severe"
        />
      </div>

      <div className="mx-4 flex items-center justify-between gap-3 rounded-lg border border-line/80 bg-ink/35 px-3 py-2.5">
        <div>
          <div className="text-[11px] font-medium text-slate-200">Beta-blockade</div>
          <div className="mt-0.5 text-[9px] text-steel">Blunts sympathetic rate and inotropy</div>
        </div>
        <button
          type="button"
          onClick={() => update({ betaBlocker: !inputs.betaBlocker })}
          aria-pressed={inputs.betaBlocker}
          className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
            inputs.betaBlocker ? 'border-mint/50 bg-mint/25' : 'border-line bg-slate-800'
          }`}
        >
          <span
            className={`absolute top-0.5 h-[18px] w-[18px] rounded-full transition-all ${
              inputs.betaBlocker ? 'left-[22px] bg-mint' : 'left-0.5 bg-slate-400'
            }`}
          />
          <span className="sr-only">Toggle beta-blockade</span>
        </button>
      </div>

      <div className="mt-4 border-t border-line/80 px-4 pb-4 pt-3">
        <div className="flex items-center justify-between">
          <Eyebrow>Rhythm library</Eyebrow>
          {locked ? (
            <span className="font-mono text-[8px] uppercase tracking-widest text-amber">
              Locked · case challenge
            </span>
          ) : (
            <span className="font-mono text-[8px] uppercase tracking-widest text-steel">
              6 pathways
            </span>
          )}
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {RHYTHMS.map((rhythm) => {
            const active = inputs.rhythm === rhythm
            return (
              <button
                key={rhythm}
                type="button"
                disabled={locked}
                onClick={() => update({ rhythm })}
                className={`group rounded-md border px-2 py-2 text-left transition-all disabled:cursor-not-allowed ${
                  active
                    ? 'border-white/20 bg-white/[0.075]'
                    : 'border-line/70 bg-ink/20 hover:border-white/15 hover:bg-white/[0.04]'
                } ${locked ? 'opacity-45' : ''}`}
              >
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: RHYTHM_COLORS[rhythm] }}
                  />
                  <span
                    className={`font-mono text-[9px] font-semibold uppercase tracking-wide ${
                      active ? 'text-slate-100' : 'text-steel'
                    }`}
                  >
                    {rhythmShort(rhythm)}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-[9px] text-steel/90">
                  {rhythmLabel(rhythm).replace('Normal ', '').replace('First-Degree ', '1° ')}
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 min-h-[28px] text-[10px] leading-relaxed text-steel">
          {RHYTHM_COPY[inputs.rhythm]}
        </p>
      </div>
    </Panel>
  )
}
