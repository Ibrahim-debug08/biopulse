import { useEffect, useRef } from 'react'
import { rhythmLabel, rhythmShort } from '../sim/physiology'
import type { SimulationApi } from '../sim/useSimulation'
import type { Rhythm } from '../sim/types'
import { drawAbp, drawEcg, drawPleth } from '../render/monitor'
import { ActivityIcon, DropletIcon, Eyebrow, GaugeIcon, HeartIcon, Panel, PulseIcon } from './ui'

type TraceKind = 'ecg' | 'abp' | 'pleth'

const TRACE_DRAWERS: Record<TraceKind, typeof drawEcg> = {
  ecg: drawEcg,
  abp: drawAbp,
  pleth: drawPleth,
}

function Trace({
  kind,
  height,
  label,
  right,
  engine,
}: {
  kind: TraceKind
  height: number
  label: string
  right?: string
  engine: SimulationApi['engine']
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    const draw = TRACE_DRAWERS[kind]

    const render = () => {
      const width = canvas.clientWidth
      if (width > 0) {
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        const pixelWidth = Math.round(width * dpr)
        const pixelHeight = Math.round(height * dpr)
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
          canvas.width = pixelWidth
          canvas.height = pixelHeight
        }
        draw(ctx, width, height, dpr, engine)
      }
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [engine, height, kind])

  return (
    <div className="relative overflow-hidden" style={{ height }}>
      <canvas ref={canvasRef} className="block h-full w-full" style={{ height }} />
      <div className="pointer-events-none absolute inset-x-3 top-2 flex items-start justify-between">
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-white/45">
          {label}
        </span>
        {right ? (
          <span className="font-mono text-[9px] font-medium tracking-wide text-white/40">{right}</span>
        ) : null}
      </div>
    </div>
  )
}

function rhythmTone(rhythm: Rhythm) {
  if (rhythm === 'vfib') return 'text-crimson border-crimson/40 bg-crimson/10'
  if (rhythm === 'afib') return 'text-amber border-amber/30 bg-amber/10'
  if (rhythm === 'bradycardia' || rhythm === 'av_block_1')
    return 'text-sky border-sky/30 bg-sky/10'
  if (rhythm === 'sinus_tachycardia') return 'text-orange border-orange/30 bg-orange/10'
  return 'text-mint border-mint/30 bg-mint/10'
}

export function MonitorPanel({ api, masked }: { api: SimulationApi; masked: boolean }) {
  const { vitals, engine } = api
  const arrest = vitals.rhythm === 'vfib'
  const hrText = arrest ? '0' : `${Math.round(vitals.hr)}`
  const bpText = arrest ? '0/0' : `${Math.round(vitals.sbp)}/${Math.round(vitals.dbp)}`

  return (
    <Panel className={`overflow-hidden ${arrest ? 'alarm-border' : ''}`}>
      <div className="flex items-center justify-between border-b border-line/80 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2 w-2">
            <span
              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${
                arrest ? 'bg-crimson' : 'bg-mint'
              }`}
            />
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                arrest ? 'bg-crimson' : 'bg-mint'
              }`}
            />
          </span>
          <div>
            <Eyebrow>Bedside monitor</Eyebrow>
            <div className="mt-0.5 text-[11px] text-steel">Continuous ECG · invasive arterial line</div>
          </div>
        </div>
        <div className="rounded border border-line bg-ink/60 px-2 py-1 font-mono text-[9px] uppercase tracking-widest text-steel">
          Lead II · 25 mm/s
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-crimson/10 text-crimson">
            <HeartIcon className="h-5 w-5" />
          </span>
          <div>
            {masked ? (
              <div className="font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-amber">
                Case · rhythm masked
              </div>
            ) : (
              <div className={`text-[13px] font-semibold ${arrest ? 'text-crimson' : 'text-slate-100'}`}>
                {rhythmLabel(vitals.rhythm)}
              </div>
            )}
            <div className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-steel">
              {masked ? 'Interpret the live tracing' : 'Live interpretation'}
            </div>
          </div>
        </div>
        <div
          className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${rhythmTone(
            vitals.rhythm,
          )}`}
        >
          {arrest ? 'Pulseless' : masked ? 'Unknown' : rhythmShort(vitals.rhythm)}
        </div>
      </div>

      <div className="grid grid-cols-[1.05fr_1.25fr_0.9fr] border-y border-line/80 bg-ink/35">
        <div className="border-r border-line/70 px-4 py-3">
          <div className="flex items-center justify-between">
            <Eyebrow>Heart rate</Eyebrow>
            <PulseIcon className="h-3.5 w-3.5 text-crimson/70" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span
              className={`font-mono text-[38px] font-semibold leading-none tracking-tight ${
                arrest ? 'animate-pulse text-crimson' : 'text-slate-50'
              }`}
            >
              {hrText}
            </span>
            <span className="text-[10px] text-steel">bpm</span>
          </div>
        </div>
        <div className="border-r border-line/70 px-4 py-3">
          <div className="flex items-center justify-between">
            <Eyebrow>Arterial</Eyebrow>
            <ActivityIcon className="h-3.5 w-3.5 text-crimson/70" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono text-[24px] font-semibold leading-none tracking-tight text-slate-50">
              {bpText}
            </span>
            <span className="text-[10px] text-steel">mmHg</span>
          </div>
          <div className="mt-1 font-mono text-[9px] uppercase tracking-wider text-steel">
            MAP {arrest ? 0 : Math.round(vitals.map)} · {arrest ? 'no pulse' : 'perfusing'}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <Eyebrow>SpO₂</Eyebrow>
            <DropletIcon className="h-3.5 w-3.5 text-sky/70" />
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span
              className={`font-mono text-[28px] font-semibold leading-none tracking-tight ${
                vitals.spo2 < 90 ? 'text-amber' : 'text-slate-50'
              }`}
            >
              {Math.round(vitals.spo2)}
            </span>
            <span className="text-[10px] text-steel">%</span>
          </div>
          <div className="mt-1 font-mono text-[9px] uppercase tracking-wider text-steel">
            {arrest ? 'critical' : 'pulse oximetry'}
          </div>
        </div>
      </div>

      <div className="divide-y divide-line/70">
        <Trace
          kind="ecg"
          height={176}
          label="ECG · II"
          right={`${arrest ? '---' : Math.round(vitals.hr)} bpm`}
          engine={engine}
        />
        <Trace kind="abp" height={90} label="ART · radial" right={`${bpText} mmHg`} engine={engine} />
        <Trace
          kind="pleth"
          height={56}
          label="SpO₂ · pleth"
          right={`${Math.round(vitals.spo2)} %`}
          engine={engine}
        />
      </div>

      <div className="grid grid-cols-3 divide-x divide-line/70 border-t border-line/80 bg-ink/40">
        <div className="px-4 py-2.5">
          <div className="flex items-center gap-1.5 text-steel">
            <GaugeIcon className="h-3 w-3" />
            <span className="text-[9px] uppercase tracking-wider">Cardiac output</span>
          </div>
          <div className="mt-1 font-mono text-[15px] text-slate-100">
            {vitals.co.toFixed(1)} <span className="text-[9px] text-steel">L/min</span>
          </div>
        </div>
        <div className="px-4 py-2.5">
          <div className="text-[9px] uppercase tracking-wider text-steel">Stroke volume</div>
          <div className="mt-1 font-mono text-[15px] text-slate-100">
            {Math.round(vitals.sv)} <span className="text-[9px] text-steel">mL</span>
          </div>
        </div>
        <div className="px-3 py-2.5">
          <div className="text-[9px] uppercase tracking-wider text-steel">Timing</div>
          <div className="mt-1 font-mono text-[11px] text-slate-200">
            PR {Math.round(vitals.prSec * 1000)} · QRS 86
          </div>
        </div>
      </div>

      {arrest ? (
        <div className="flex items-center gap-2 border-t border-crimson/30 bg-crimson/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-crimson">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-crimson" />
          Ventricular fibrillation · start CPR · prepare defibrillator
        </div>
      ) : null}
    </Panel>
  )
}
