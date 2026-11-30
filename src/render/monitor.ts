import { abpSampleAt, ecgSampleAt, plethSampleAt } from '../sim/ecg'
import type { SimulationEngine } from '../sim/engine'

export const TRACE_WINDOW_SEC = 6

const COLORS = {
  bg: '#03080d',
  gridMinor: 'rgba(70, 110, 135, 0.12)',
  gridMajor: 'rgba(90, 140, 165, 0.22)',
  ecg: '#5df2b8',
  abp: '#ff6f7d',
  pleth: '#58c8f5',
}

function prep(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, w, h)
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const minorX = w / 150
  const majorX = minorX * 5
  const minorY = h / 20
  const majorY = minorY * 4.2

  ctx.lineWidth = 1
  ctx.strokeStyle = COLORS.gridMinor
  ctx.beginPath()
  for (let x = 0; x < w; x += minorX) {
    ctx.moveTo(Math.round(x) + 0.5, 0)
    ctx.lineTo(Math.round(x) + 0.5, h)
  }
  for (let y = 0; y < h; y += minorY) {
    ctx.moveTo(0, Math.round(y) + 0.5)
    ctx.lineTo(w, Math.round(y) + 0.5)
  }
  ctx.stroke()

  ctx.strokeStyle = COLORS.gridMajor
  ctx.beginPath()
  for (let x = 0; x < w; x += majorX) {
    ctx.moveTo(Math.round(x) + 0.5, 0)
    ctx.lineTo(Math.round(x) + 0.5, h)
  }
  for (let y = 0; y < h; y += majorY) {
    ctx.moveTo(0, Math.round(y) + 0.5)
    ctx.lineTo(w, Math.round(y) + 0.5)
  }
  ctx.stroke()
}

function traceLine(
  ctx: CanvasRenderingContext2D,
  w: number,
  valueAt: (t: number) => number,
  now: number,
  color: string,
  gain: number,
  baseline: number,
  lineWidth = 1.6,
) {
  ctx.save()
  ctx.beginPath()
  const step = 1
  for (let x = 0; x <= w; x += step) {
    const t = now - TRACE_WINDOW_SEC + (x / w) * TRACE_WINDOW_SEC
    const value = valueAt(t)
    const y = baseline - value * gain
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.shadowColor = color
  ctx.shadowBlur = 7
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.restore()
}

export function drawEcg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  engine: SimulationEngine,
) {
  prep(ctx, w, h, dpr)
  drawGrid(ctx, w, h)
  const baseline = h * 0.64
  const gain = h * 0.4

  traceLine(
    ctx,
    w,
    (t) =>
      ecgSampleAt(t, engine.beats, {
        rhythm: engine.vitals.rhythm,
        prSec: engine.vitals.prSec,
        hr: engine.vitals.hr,
      }),
    engine.now,
    COLORS.ecg,
    gain,
    baseline,
    1.7,
  )

  ctx.fillStyle = COLORS.ecg
  ctx.shadowColor = COLORS.ecg
  ctx.shadowBlur = 10
  const y = baseline - ecgSampleAt(engine.now, engine.beats, {
    rhythm: engine.vitals.rhythm,
    prSec: engine.vitals.prSec,
    hr: engine.vitals.hr,
  }) * gain
  ctx.beginPath()
  ctx.arc(w - 2, y, 2.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
}

export function drawAbp(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  engine: SimulationEngine,
) {
  prep(ctx, w, h, dpr)
  drawGrid(ctx, w, h)
  const { sbp, dbp, rhythm } = engine.vitals
  const pad = 8
  const top = 220
  const valueAt = (t: number) => abpSampleAt(t, engine.beats, sbp, dbp, rhythm)
  const yFor = (value: number) => h - pad - (value / top) * (h - pad * 2)
  const baselineY = h - pad

  const gradient = ctx.createLinearGradient(0, 0, 0, h)
  gradient.addColorStop(0, 'rgba(255, 111, 125, 0.22)')
  gradient.addColorStop(1, 'rgba(255, 111, 125, 0)')

  ctx.beginPath()
  ctx.moveTo(0, baselineY)
  for (let x = 0; x <= w; x += 1) {
    const t = engine.now - TRACE_WINDOW_SEC + (x / w) * TRACE_WINDOW_SEC
    ctx.lineTo(x, yFor(valueAt(t)))
  }
  ctx.lineTo(w, baselineY)
  ctx.closePath()
  ctx.fillStyle = gradient
  ctx.fill()

  traceLine(ctx, w, valueAt, engine.now, COLORS.abp, (h - pad * 2) / top, baselineY, 1.7)

  if (rhythm === 'vfib') {
    ctx.fillStyle = 'rgba(255, 111, 125, 0.65)'
    ctx.font = '600 10px ui-monospace, monospace'
    ctx.fillText('NO PULSE', 10, 16)
  }
}

export function drawPleth(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  engine: SimulationEngine,
) {
  prep(ctx, w, h, dpr)
  drawGrid(ctx, w, h)
  const pad = 5
  traceLine(
    ctx,
    w,
    (t) => plethSampleAt(t, engine.beats, engine.vitals.rhythm),
    engine.now,
    COLORS.pleth,
    h - pad * 2 - 4,
    h - pad,
    1.5,
  )
}
