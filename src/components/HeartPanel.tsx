import { memo, useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ANATOMY_BY_ID, ANATOMY_PARTS, DEFAULT_ANATOMY, type AnatomyPart } from '../data/anatomy'
import type { SimulationEngine } from '../sim/engine'
import { atrioventricularOpen, cardiacPhaseAt, semilunarOpen } from '../sim/rhythm'
import type { SimulationApi } from '../sim/useSimulation'
import { Eyebrow, Panel } from './ui'

const OUTER_PATH =
  'M 342 160 C 405 140 480 160 516 210 C 550 256 556 320 540 378 C 566 442 556 528 516 588 C 476 648 400 682 332 670 C 262 658 194 612 170 544 C 152 488 158 422 176 368 C 160 316 174 258 210 222 C 246 186 290 168 342 160 Z'

const CHAMBERS = {
  ra: 'M 300 244 C 262 232 220 240 198 266 C 178 290 176 330 188 356 C 198 378 220 392 250 392 C 274 392 292 382 306 366 L 312 310 L 308 260 Z',
  rv: 'M 190 410 C 182 458 194 520 224 566 C 252 610 296 640 340 646 L 354 560 L 344 452 L 332 402 C 286 390 232 396 190 410 Z',
  la: 'M 404 222 C 448 208 494 220 514 248 C 534 276 534 322 518 350 C 504 374 480 386 456 384 L 398 366 L 392 300 Z',
  lv: 'M 366 394 C 408 388 458 402 488 440 C 520 484 522 548 492 598 C 466 642 420 660 382 650 L 368 570 L 358 482 L 358 420 Z',
}

const AORTA = 'M 374 404 C 376 350 380 300 394 262 C 410 218 432 188 466 176 C 500 164 536 180 548 212 C 560 244 556 292 552 340'
const AORTA_BRANCHES = [
  'M 452 180 C 450 154 448 134 446 114',
  'M 486 172 C 489 150 491 132 493 112',
  'M 523 188 C 532 170 541 152 548 134',
]
const PULMONARY = 'M 318 404 C 316 352 306 306 286 270 C 266 234 236 212 204 206'
const PA_BRANCHES = [
  'M 267 240 C 232 214 198 198 164 192',
  'M 267 240 C 303 214 334 196 372 184',
]
const SVC = 'M 252 64 C 252 122 250 180 252 238'
const IVC = 'M 192 420 C 172 450 154 484 146 524'
const PULMONARY_VEINS = [
  'M 628 258 C 582 262 550 270 514 286',
  'M 630 334 C 582 334 546 332 510 330',
]

const VENOUS_FLOW = [
  'M 252 72 C 252 140 252 220 262 272 C 272 322 284 362 280 402',
  'C 276 446 270 492 284 532 C 298 572 324 582 328 540',
  'C 332 500 322 442 320 408 C 318 382 314 370 306 344',
  'C 296 310 290 286 288 258 C 284 224 270 204 242 190',
  'C 220 180 200 176 186 170',
].join(' ')

const ARTERIAL_FLOW = [
  'M 620 300 C 570 300 530 300 498 304 C 466 308 442 332 432 364',
  'C 424 392 430 432 438 468 C 446 510 450 550 436 566',
  'C 418 584 400 556 396 520 C 392 480 392 440 388 408',
  'C 384 378 380 356 382 328 C 384 296 396 272 414 246',
  'C 432 220 452 200 480 194 C 510 188 534 202 548 230',
  'C 558 250 560 272 558 294',
].join(' ')

const SA_TO_AV = 'M 278 252 C 296 292 312 342 334 388'
const HIS = 'M 336 404 C 342 448 346 490 348 524'
const LEFT_BRANCH = 'M 348 524 C 378 554 424 586 470 612'
const RIGHT_BRANCH = 'M 348 524 C 314 560 286 600 256 630'
const PURKINJE = [
  'M 470 612 C 494 625 508 642 514 660',
  'M 442 592 C 460 612 470 634 474 656',
  'M 408 566 C 424 592 432 618 434 640',
  'M 256 630 C 238 644 228 658 224 670',
  'M 288 596 C 274 618 266 640 264 658',
  'M 318 562 C 306 586 300 612 298 634',
]

const VALVES = {
  tricuspid: { x1: 226, y1: 404, x2: 320, y2: 398, label: 'TV', lx: 248, ly: 424 },
  mitral: { x1: 398, y1: 390, x2: 492, y2: 396, label: 'MV', lx: 468, ly: 416 },
  pulmonary: { x1: 304, y1: 366, x2: 334, y2: 362, label: 'PV', lx: 282, ly: 346 },
  aortic: { x1: 356, y1: 380, x2: 394, y2: 376, label: 'AV', lx: 404, ly: 364 },
} as const

type ValveId = keyof typeof VALVES

interface LUTPoint {
  x: number
  y: number
}

function buildLut(path: SVGPathElement | null): LUTPoint[] {
  if (!path) return []
  const length = path.getTotalLength()
  if (!length) return []
  const points: LUTPoint[] = []
  const step = 2
  for (let d = 0; d <= length; d += step) {
    const point = path.getPointAtLength(d)
    points.push({ x: point.x, y: point.y })
  }
  return points
}

function sampleLut(lut: LUTPoint[], p: number): LUTPoint {
  if (!lut.length) return { x: 0, y: 0 }
  const index = Math.min(lut.length - 1, Math.max(0, Math.floor(p * (lut.length - 1))))
  return lut[index]
}

function ValveGraphic({
  geometry,
  leftRef,
  rightRef,
  active,
}: {
  geometry: (typeof VALVES)[ValveId]
  leftRef: (element: SVGGElement | null) => void
  rightRef: (element: SVGGElement | null) => void
  active: boolean
}) {
  const { x1, y1, x2, y2, label, lx, ly } = geometry
  const length = Math.hypot(x2 - x1, y2 - y1)
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
  const leaf = length * 0.56
  const centerX = (x1 + x2) / 2
  const centerY = (y1 + y2) / 2

  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c98f90" strokeWidth={1.2} opacity={0.55} />
      <g transform={`translate(${x1} ${y1}) rotate(${angle})`}>
        <g ref={leftRef}>
          <path
            d={`M 0 0 Q ${leaf * 0.45} -8 ${leaf} 0 Q ${leaf * 0.45} 5 0 1.5 Z`}
            fill="url(#valveFill)"
            stroke="#ffe5df"
            strokeWidth={0.9}
            strokeLinejoin="round"
            opacity={0.9}
          />
        </g>
      </g>
      <g transform={`translate(${x2} ${y2}) rotate(${angle + 180})`}>
        <g ref={rightRef}>
          <path
            d={`M 0 0 Q ${leaf * 0.45} -8 ${leaf} 0 Q ${leaf * 0.45} 5 0 1.5 Z`}
            fill="url(#valveFill)"
            stroke="#ffe5df"
            strokeWidth={0.9}
            strokeLinejoin="round"
            opacity={0.9}
          />
        </g>
      </g>
      <circle
        cx={centerX}
        cy={centerY}
        r={active ? 17 : 0}
        fill="none"
        stroke="#5eead4"
        strokeWidth={1.4}
        opacity={active ? 0.9 : 0}
        pointerEvents="none"
      />
      <text
        x={lx}
        y={ly}
        fill={active ? '#8ef5e2' : '#d4aaaa'}
        fontSize={8.5}
        fontFamily="ui-monospace, monospace"
        letterSpacing={1}
      >
        {label}
      </text>
    </g>
  )
}

const HeartScene = memo(function HeartScene({
  engine,
  selected,
  hovered,
  onSelect,
  onHover,
}: {
  engine: SimulationEngine
  selected: string
  hovered: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}) {
  const venousPathRef = useRef<SVGPathElement | null>(null)
  const arterialPathRef = useRef<SVGPathElement | null>(null)
  const saAvPathRef = useRef<SVGPathElement | null>(null)
  const hisPathRef = useRef<SVGPathElement | null>(null)
  const leftBranchPathRef = useRef<SVGPathElement | null>(null)
  const rightBranchPathRef = useRef<SVGPathElement | null>(null)

  const venousLut = useRef<LUTPoint[]>([])
  const arterialLut = useRef<LUTPoint[]>([])
  const saAvLut = useRef<LUTPoint[]>([])
  const hisLut = useRef<LUTPoint[]>([])
  const leftLut = useRef<LUTPoint[]>([])
  const rightLut = useRef<LUTPoint[]>([])

  const venousParticleRefs = useRef<(SVGCircleElement | null)[]>([])
  const arterialParticleRefs = useRef<(SVGCircleElement | null)[]>([])
  const atrialOrbRef = useRef<SVGCircleElement | null>(null)
  const hisOrbRef = useRef<SVGCircleElement | null>(null)
  const leftOrbRef = useRef<SVGCircleElement | null>(null)
  const rightOrbRef = useRef<SVGCircleElement | null>(null)
  const saNodeRef = useRef<SVGCircleElement | null>(null)
  const avNodeRef = useRef<SVGCircleElement | null>(null)
  const hisNodeRef = useRef<SVGCircleElement | null>(null)

  const valveRefs = useRef<Record<ValveId, { left: SVGGElement | null; right: SVGGElement | null }>>({
    tricuspid: { left: null, right: null },
    mitral: { left: null, right: null },
    pulmonary: { left: null, right: null },
    aortic: { left: null, right: null },
  })

  const chamberRefs = useRef<Record<'ra' | 'rv' | 'la' | 'lv', SVGGElement | null>>({
    ra: null,
    rv: null,
    la: null,
    lv: null,
  })

  useEffect(() => {
    venousLut.current = buildLut(venousPathRef.current)
    arterialLut.current = buildLut(arterialPathRef.current)
    saAvLut.current = buildLut(saAvPathRef.current)
    hisLut.current = buildLut(hisPathRef.current)
    leftLut.current = buildLut(leftBranchPathRef.current)
    rightLut.current = buildLut(rightBranchPathRef.current)

    let raf = 0
    let flowTime = 0
    let last = performance.now()

    const frame = (time: number) => {
      const dt = Math.min(0.06, Math.max(0, (time - last) / 1000))
      last = time
      const now = engine.now
      const { rhythm, hr, prSec } = engine.vitals
      const fib = rhythm === 'vfib'
      if (engine.running && !fib) flowTime += dt

      const phase = cardiacPhaseAt(engine.beats, now)
      const av = fib ? 0.1 + 0.08 * Math.sin(now * 19) : atrioventricularOpen(phase.phase)
      const sl = fib ? 0.12 + 0.1 * Math.sin(now * 23 + 1) : semilunarOpen(phase.phase)

      const setOpen = (id: ValveId, amount: number) => {
        const refs = valveRefs.current[id]
        if (refs.left) refs.left.setAttribute('transform', `rotate(${amount * 52} 0 0)`)
        if (refs.right) refs.right.setAttribute('transform', `rotate(${-amount * 52} 0 0)`)
      }
      setOpen('tricuspid', av)
      setOpen('mitral', av)
      setOpen('aortic', sl)
      setOpen('pulmonary', sl)

      const ventricularScale = 1 - 0.022 * sl - (fib ? 0.006 * Math.sin(now * 31) : 0)
      const afib = rhythm === 'afib'
      const atrialKick = fib || afib ? 0 : Math.max(0, Math.min(1, (phase.phase - 0.86) / 0.12))
      const atrialScale = 1 - 0.018 * atrialKick

      const scaleGroup = (group: SVGGElement | null, cx: number, cy: number, scale: number) => {
        if (group) {
          group.setAttribute(
            'transform',
            `translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`,
          )
        }
      }
      scaleGroup(chamberRefs.current.lv, 440, 530, ventricularScale)
      scaleGroup(chamberRefs.current.rv, 270, 530, ventricularScale)
      scaleGroup(chamberRefs.current.la, 460, 305, atrialScale)
      scaleGroup(chamberRefs.current.ra, 250, 320, atrialScale)

      const untilR = phase.rr - phase.sinceBeat
      const atrialProgress =
        untilR >= 0 && untilR <= prSec + 0.03
          ? Math.min(1, Math.max(0, (prSec + 0.03 - untilR) / Math.max(0.08, prSec)))
          : 0
      const since = phase.sinceBeat
      const ventricularProgress = since <= 0.14 ? Math.min(1, since / 0.14) : 0

      const setGlow = (node: SVGCircleElement | null, amount: number) => {
        node?.setAttribute('opacity', String(0.3 + 0.7 * amount))
        node?.setAttribute('r', String(5 + 3.5 * amount))
      }
      if (fib) {
        const chaos = 0.35 + 0.3 * Math.sin(now * 15)
        setGlow(saNodeRef.current, chaos)
        setGlow(avNodeRef.current, chaos)
        setGlow(hisNodeRef.current, chaos)
      } else {
        setGlow(
          saNodeRef.current,
          afib ? 0.16 + 0.1 * Math.sin(now * 9) : atrialProgress > 0 && atrialProgress < 0.55 ? 1 : 0,
        )
        setGlow(avNodeRef.current, atrialProgress > 0.85 ? 1 : 0)
        setGlow(hisNodeRef.current, since < 0.05 ? 1 : 0)
      }

      const placeOrb = (
        orb: SVGCircleElement | null,
        lut: LUTPoint[],
        progress: number,
        visible: number,
      ) => {
        if (!orb) return
        if (visible <= 0.01 || !lut.length) {
          orb.setAttribute('opacity', '0')
          return
        }
        const point = sampleLut(lut, progress)
        orb.setAttribute('cx', String(point.x))
        orb.setAttribute('cy', String(point.y))
        orb.setAttribute('opacity', String(visible))
      }

      if (fib) {
        placeOrb(atrialOrbRef.current, saAvLut.current, 0, 0)
        placeOrb(hisOrbRef.current, hisLut.current, 0, 0)
        placeOrb(leftOrbRef.current, leftLut.current, 0, 0)
        placeOrb(rightOrbRef.current, rightLut.current, 0, 0)
      } else {
        const atrialVisible =
          !afib && atrialProgress > 0.02 && atrialProgress < 0.99
            ? Math.sin(Math.PI * atrialProgress)
            : 0
        placeOrb(atrialOrbRef.current, saAvLut.current, atrialProgress, atrialVisible)
        placeOrb(hisOrbRef.current, hisLut.current, Math.min(1, since / 0.05), since < 0.05 ? 1 : 0)
        const branchVisible = ventricularProgress > 0.05 && ventricularProgress < 0.98 ? 1 : 0
        placeOrb(leftOrbRef.current, leftLut.current, ventricularProgress, branchVisible)
        placeOrb(rightOrbRef.current, rightLut.current, ventricularProgress, branchVisible)
      }

      const cycle = Math.min(6, Math.max(2.2, 4.3 * Math.sqrt(60 / Math.max(35, hr))))
      const moveParticles = (
        refs: (SVGCircleElement | null)[],
        lut: LUTPoint[],
        phaseOffset: number,
      ) => {
        if (!lut.length) return
        for (let index = 0; index < refs.length; index += 1) {
          const circle = refs[index]
          if (!circle) continue
          const progress = (((index / refs.length + phaseOffset + flowTime / cycle) % 1) + 1) % 1
          const point = sampleLut(lut, progress)
          const fade = Math.min(1, progress * 14, (1 - progress) * 14)
          circle.setAttribute('cx', String(point.x))
          circle.setAttribute('cy', String(point.y))
          circle.setAttribute('opacity', String(fib ? 0.22 : 0.35 + 0.65 * fade))
          circle.setAttribute('r', String(2.1 + 0.5 * Math.sin((index + flowTime) * 1.7)))
        }
      }
      moveParticles(venousParticleRefs.current, venousLut.current, 0)
      moveParticles(arterialParticleRefs.current, arterialLut.current, 0.5)

      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [engine])

  const hot = useCallback(
    (id: string) => {
      return {
        role: 'button' as const,
        tabIndex: 0,
        'aria-label': ANATOMY_BY_ID[id]?.name ?? id,
        className: 'cursor-pointer outline-none',
        onPointerEnter: () => onHover(id),
        onPointerLeave: () => onHover(null),
        onFocus: () => onHover(id),
        onBlur: () => onHover(null),
        onClick: () => onSelect(id),
        onKeyDown: (event: KeyboardEvent<SVGElement>) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect(id)
          }
        },
      }
    },
    [onHover, onSelect],
  )

  const visibleId = hovered ?? selected
  const highlight = (id: string) =>
    visibleId === id
      ? {
          stroke: '#5eead4',
          strokeWidth: 2.6,
          filter: 'url(#chamberGlow)',
        }
      : { stroke: 'transparent', strokeWidth: 0 }

  return (
    <svg
      viewBox="0 0 660 740"
      role="img"
      aria-label="Interactive cross-section of the human heart and conduction system"
      className="h-full max-h-[720px] w-full"
    >
      <defs>
        <radialGradient id="muscle" cx="46%" cy="38%" r="72%">
          <stop offset="0%" stopColor="#9a3f46" />
          <stop offset="48%" stopColor="#70262e" />
          <stop offset="100%" stopColor="#3a1016" />
        </radialGradient>
        <linearGradient id="rightBlood" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#2f8fbd" />
          <stop offset="55%" stopColor="#1b5a80" />
          <stop offset="100%" stopColor="#0d3048" />
        </linearGradient>
        <linearGradient id="leftBlood" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#e15f66" />
          <stop offset="50%" stopColor="#a92f3c" />
          <stop offset="100%" stopColor="#5c111d" />
        </linearGradient>
        <linearGradient id="aortaFill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c4454b" />
          <stop offset="50%" stopColor="#8e202b" />
          <stop offset="100%" stopColor="#5f141e" />
        </linearGradient>
        <linearGradient id="paFill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3e94bc" />
          <stop offset="55%" stopColor="#216b8e" />
          <stop offset="100%" stopColor="#12415e" />
        </linearGradient>
        <filter id="heartGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="12" stdDeviation="16" floodColor="#e14654" floodOpacity="0.18" />
        </filter>
        <filter id="chamberGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#5eead4" floodOpacity="0.65" />
        </filter>
        <filter id="nodeGlow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="valveFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff1ed" />
          <stop offset="100%" stopColor="#d8a09e" />
        </linearGradient>
      </defs>

      <ellipse cx="350" cy="410" rx="230" ry="270" fill="#7e2633" opacity="0.07" />

      <path
        d={OUTER_PATH}
        fill="url(#muscle)"
        stroke="#b34c54"
        strokeWidth="2"
        strokeOpacity="0.55"
        filter="url(#heartGlow)"
      />
      <path
        d={OUTER_PATH}
        fill="none"
        stroke="#f08a8d"
        strokeWidth="0.8"
        opacity="0.28"
        transform="translate(-4 -3) scale(0.985) translate(5 4)"
      />

      <g opacity="0.15" stroke="#f3b0a9" strokeWidth="0.7" fill="none">
        <path d="M 210 250 C 190 330 190 460 230 550" />
        <path d="M 470 220 C 520 300 530 440 492 560" />
        <path d="M 240 590 C 290 640 370 652 440 614" />
        <path d="M 300 210 C 270 300 270 500 330 620" />
      </g>

      <g ref={(el) => { chamberRefs.current.ra = el }}>
        <path d={CHAMBERS.ra} fill="url(#rightBlood)" opacity="0.96" />
        <path d={CHAMBERS.ra} fill="none" stroke="#8bd4f2" strokeWidth="1.1" opacity="0.32" />
        <path d="M 210 300 C 232 334 240 358 250 374 M 220 278 C 246 292 264 300 286 300" fill="none" stroke="#8bd4f2" strokeWidth="1.6" opacity="0.15" />
        <path d={CHAMBERS.ra} fill="none" {...highlight('ra')} />
      </g>
      <g ref={(el) => { chamberRefs.current.rv = el }}>
        <path d={CHAMBERS.rv} fill="url(#rightBlood)" opacity="0.96" />
        <path d={CHAMBERS.rv} fill="none" stroke="#8bd4f2" strokeWidth="1.1" opacity="0.32" />
        <path d="M 214 458 C 232 484 228 514 248 542 M 258 584 C 276 602 292 620 316 632 M 238 520 C 252 542 246 566 262 586" fill="none" stroke="#8bd4f2" strokeWidth="2" opacity="0.16" />
        <path d="M 308 570 C 314 594 322 612 334 626" fill="none" stroke="#8bd4f2" strokeWidth="3.5" opacity="0.12" />
        <path d={CHAMBERS.rv} fill="none" {...highlight('rv')} />
      </g>
      <g ref={(el) => { chamberRefs.current.la = el }}>
        <path d={CHAMBERS.la} fill="url(#leftBlood)" opacity="0.96" />
        <path d={CHAMBERS.la} fill="none" stroke="#ffb2ae" strokeWidth="1.1" opacity="0.32" />
        <path d="M 414 268 C 440 282 454 292 472 292 M 410 334 C 434 320 452 316 480 326" fill="none" stroke="#ffb2ae" strokeWidth="1.6" opacity="0.15" />
        <path d={CHAMBERS.la} fill="none" {...highlight('la')} />
      </g>
      <g ref={(el) => { chamberRefs.current.lv = el }}>
        <path d={CHAMBERS.lv} fill="url(#leftBlood)" opacity="0.96" />
        <path d={CHAMBERS.lv} fill="none" stroke="#ffb2ae" strokeWidth="1.1" opacity="0.32" />
        <path d="M 392 446 C 410 472 402 500 424 526 M 438 546 C 454 568 452 594 470 606 M 388 508 C 404 534 398 562 416 584" fill="none" stroke="#ffb2ae" strokeWidth="2" opacity="0.16" />
        <path d="M 480 512 C 470 542 462 570 464 596" fill="none" stroke="#ffb2ae" strokeWidth="3.5" opacity="0.13" />
        <path d={CHAMBERS.lv} fill="none" {...highlight('lv')} />
      </g>

      <path
        d="M 340 390 C 338 470 350 560 382 650 C 366 658 350 656 340 646 C 324 560 326 470 330 400 Z"
        fill="url(#muscle)"
        stroke="#b85b61"
        strokeWidth="1"
        opacity="0.98"
      />
      <path d="M 358 410 C 356 490 366 570 396 634" stroke="#e89493" strokeWidth="1.1" opacity="0.45" fill="none" />

      <g>
        <path d={AORTA} fill="none" stroke="#47151b" strokeWidth="34" strokeLinecap="round" />
        <path d={AORTA} fill="none" stroke="url(#aortaFill)" strokeWidth="24" strokeLinecap="round" />
        {AORTA_BRANCHES.map((branch) => (
          <g key={branch}>
            <path d={branch} fill="none" stroke="#47151b" strokeWidth="13" strokeLinecap="round" />
            <path d={branch} fill="none" stroke="#9b2b35" strokeWidth="8" strokeLinecap="round" />
          </g>
        ))}
        <path
          d={AORTA}
          fill="none"
          stroke={visibleId === 'aorta' ? '#5eead4' : 'transparent'}
          strokeWidth="4"
          opacity="0.55"
        />
      </g>

      <g>
        <path d={PULMONARY} fill="none" stroke="#0b2939" strokeWidth="28" strokeLinecap="round" />
        <path d={PULMONARY} fill="none" stroke="url(#paFill)" strokeWidth="19" strokeLinecap="round" />
        {PA_BRANCHES.map((branch) => (
          <g key={branch}>
            <path d={branch} fill="none" stroke="#0b2939" strokeWidth="15" strokeLinecap="round" />
            <path d={branch} fill="none" stroke="#26799c" strokeWidth="9" strokeLinecap="round" />
          </g>
        ))}
        <path
          d={PULMONARY}
          fill="none"
          stroke={visibleId === 'pulmonary_artery' ? '#5eead4' : 'transparent'}
          strokeWidth="3.5"
          opacity="0.55"
        />
      </g>

      <g>
        <path d={SVC} fill="none" stroke="#0b2939" strokeWidth="22" strokeLinecap="round" />
        <path d={SVC} fill="none" stroke="#26799c" strokeWidth="14" strokeLinecap="round" />
        <path d={IVC} fill="none" stroke="#0b2939" strokeWidth="20" strokeLinecap="round" />
        <path d={IVC} fill="none" stroke="#26799c" strokeWidth="13" strokeLinecap="round" />
        <path
          d={SVC}
          fill="none"
          stroke={visibleId === 'svc' ? '#5eead4' : 'transparent'}
          strokeWidth="3.5"
          opacity="0.55"
        />
      </g>

      <g>
        {PULMONARY_VEINS.map((vein) => (
          <g key={vein}>
            <path d={vein} fill="none" stroke="#47151b" strokeWidth="17" strokeLinecap="round" />
            <path d={vein} fill="none" stroke="#a52d38" strokeWidth="10" strokeLinecap="round" />
          </g>
        ))}
        <path
          d={PULMONARY_VEINS[0]}
          fill="none"
          stroke={visibleId === 'pulmonary_veins' ? '#5eead4' : 'transparent'}
          strokeWidth="3"
          opacity="0.55"
        />
      </g>

      <g pointerEvents="none">
        <text x="229" y="306" fill="#b7e1f4" fontSize="10" fontFamily="ui-monospace, monospace" opacity="0.72" letterSpacing="1.4">RA</text>
        <text x="250" y="530" fill="#b7e1f4" fontSize="10" fontFamily="ui-monospace, monospace" opacity="0.72" letterSpacing="1.4">RV</text>
        <text x="464" y="306" fill="#ffd3d3" fontSize="10" fontFamily="ui-monospace, monospace" opacity="0.72" letterSpacing="1.4">LA</text>
        <text x="438" y="530" fill="#ffd3d3" fontSize="10" fontFamily="ui-monospace, monospace" opacity="0.72" letterSpacing="1.4">LV</text>
        <text x="259" y="86" fill="#8fc7e0" fontSize="8.5" fontFamily="ui-monospace, monospace" opacity="0.8" letterSpacing="1.2">SVC</text>
        <text x="575" y="316" fill="#e7a2a4" fontSize="8.5" fontFamily="ui-monospace, monospace" opacity="0.8" letterSpacing="1.2">AO</text>
        <text x="146" y="240" fill="#8fc7e0" fontSize="8.5" fontFamily="ui-monospace, monospace" opacity="0.8" letterSpacing="1.2">PA</text>
        <text x="601" y="230" fill="#e7a2a4" fontSize="8.5" fontFamily="ui-monospace, monospace" opacity="0.8" letterSpacing="1.2">PV</text>
        <text x="276" y="234" fill="#ffd166" fontSize="8" fontFamily="ui-monospace, monospace" opacity="0.9" letterSpacing="1">SA</text>
        <text x="347" y="424" fill="#ffd166" fontSize="8" fontFamily="ui-monospace, monospace" opacity="0.9" letterSpacing="1">AV</text>
        <text x="349" y="488" fill="#e1b95b" fontSize="7.5" fontFamily="ui-monospace, monospace" opacity="0.75" letterSpacing="0.8">HIS</text>
        <text x="480" y="648" fill="#e1b95b" fontSize="7.5" fontFamily="ui-monospace, monospace" opacity="0.7" letterSpacing="0.8">PURKINJE</text>
      </g>

      <path ref={venousPathRef} d={VENOUS_FLOW} fill="none" stroke="none" />
      <path ref={arterialPathRef} d={ARTERIAL_FLOW} fill="none" stroke="none" />

      <g pointerEvents="none" fill="none" strokeDasharray="1.5 7" strokeLinecap="round" opacity="0.22">
        <path d={VENOUS_FLOW} stroke="#6ec8ff" strokeWidth="1.2" />
        <path d={ARTERIAL_FLOW} stroke="#ff8d99" strokeWidth="1.2" />
      </g>

      <g pointerEvents="none">
        {Array.from({ length: 22 }).map((_, index) => (
          <circle
            key={`venous-${index}`}
            ref={(el) => { venousParticleRefs.current[index] = el }}
            r={2.7}
            fill="#77dcff"
            opacity={0.95}
          />
        ))}
        {Array.from({ length: 22 }).map((_, index) => (
          <circle
            key={`arterial-${index}`}
            ref={(el) => { arterialParticleRefs.current[index] = el }}
            r={2.6}
            fill="#ff8d99"
            opacity={0.95}
          />
        ))}
      </g>

      <g fill="none" stroke="#ffd166" strokeWidth="2.1" strokeLinecap="round" filter="url(#nodeGlow)">
        <path ref={saAvPathRef} d={SA_TO_AV} opacity="0.5" />
        <path ref={hisPathRef} d={HIS} opacity="0.65" />
        <path ref={leftBranchPathRef} d={LEFT_BRANCH} opacity="0.6" />
        <path ref={rightBranchPathRef} d={RIGHT_BRANCH} opacity="0.6" />
        {PURKINJE.map((path) => (
          <path key={path} d={path} strokeWidth="1.15" opacity="0.42" />
        ))}
      </g>

      <g pointerEvents="none" filter="url(#nodeGlow)">
        <circle ref={saNodeRef} cx="278" cy="252" r="7" fill="#ffe39a" opacity="0.9" />
        <circle cx="278" cy="252" r="11" fill="none" stroke="#ffd166" strokeWidth="0.8" opacity="0.22" />
        <circle ref={avNodeRef} cx="334" cy="392" r="6.5" fill="#ffe39a" opacity="0.9" />
        <circle cx="334" cy="392" r="10.5" fill="none" stroke="#ffd166" strokeWidth="0.8" opacity="0.22" />
        <circle ref={hisNodeRef} cx="348" cy="524" r="6" fill="#ffe39a" opacity="0.7" />
        <circle ref={atrialOrbRef} r="4.2" fill="#fff3c4" opacity="0" />
        <circle ref={hisOrbRef} r="3.8" fill="#fff3c4" opacity="0" />
        <circle ref={leftOrbRef} r="3.4" fill="#ffe7a3" opacity="0" />
        <circle ref={rightOrbRef} r="3.4" fill="#ffe7a3" opacity="0" />
      </g>

      <ValveGraphic
        geometry={VALVES.tricuspid}
        leftRef={(el) => { valveRefs.current.tricuspid.left = el }}
        rightRef={(el) => { valveRefs.current.tricuspid.right = el }}
        active={visibleId === 'tricuspid'}
      />
      <ValveGraphic
        geometry={VALVES.mitral}
        leftRef={(el) => { valveRefs.current.mitral.left = el }}
        rightRef={(el) => { valveRefs.current.mitral.right = el }}
        active={visibleId === 'mitral'}
      />
      <ValveGraphic
        geometry={VALVES.aortic}
        leftRef={(el) => { valveRefs.current.aortic.left = el }}
        rightRef={(el) => { valveRefs.current.aortic.right = el }}
        active={visibleId === 'aortic_valve'}
      />
      <ValveGraphic
        geometry={VALVES.pulmonary}
        leftRef={(el) => { valveRefs.current.pulmonary.left = el }}
        rightRef={(el) => { valveRefs.current.pulmonary.right = el }}
        active={visibleId === 'pulmonary_valve'}
      />

      <g fill="transparent">
        <path d={CHAMBERS.ra} {...hot('ra')} />
        <path d={CHAMBERS.rv} {...hot('rv')} />
        <path d={CHAMBERS.la} {...hot('la')} />
        <path d={CHAMBERS.lv} {...hot('lv')} />
        <path d={AORTA} fill="none" stroke="transparent" strokeWidth="34" {...hot('aorta')} />
        <path d={PULMONARY} fill="none" stroke="transparent" strokeWidth="28" {...hot('pulmonary_artery')} />
        <path d={SVC} fill="none" stroke="transparent" strokeWidth="24" {...hot('svc')} />
        <path d={PULMONARY_VEINS[0]} fill="none" stroke="transparent" strokeWidth="18" {...hot('pulmonary_veins')} />
        <circle cx="278" cy="252" r="15" {...hot('sa_node')} />
        <circle cx="334" cy="392" r="15" {...hot('av_node')} />
        <path d={HIS} fill="none" stroke="transparent" strokeWidth="14" {...hot('his_bundle')} />
        <path d={LEFT_BRANCH} fill="none" stroke="transparent" strokeWidth="12" {...hot('purkinje')} />
        <path d={RIGHT_BRANCH} fill="none" stroke="transparent" strokeWidth="12" {...hot('purkinje')} />
        <circle cx="275" cy="401" r="17" {...hot('tricuspid')} />
        <circle cx="445" cy="393" r="17" {...hot('mitral')} />
        <circle cx="375" cy="378" r="14" {...hot('aortic_valve')} />
        <circle cx="319" cy="364" r="14" {...hot('pulmonary_valve')} />
      </g>    </svg>
  )
})

function phaseLabel(api: SimulationApi): string {
  if (api.vitals.rhythm === 'vfib') return 'Fibrillating · no effective systole'
  if (!api.running) return 'Simulation paused'
  if (api.vitals.rhythm === 'afib') return 'Irregular ventricular response'
  const phase = api.phase.phase
  if (phase < 0.05) return 'Isovolumic contraction'
  if (phase < 0.33) return 'Ventricular ejection'
  if (phase < 0.42) return 'Isovolumic relaxation'
  if (phase < 0.86) return 'Diastolic filling'
  return 'Atrial systole'
}

function valveState(api: SimulationApi, id: string): string {
  if (!(id in ANATOMY_BY_ID)) return '—'
  if (api.vitals.rhythm === 'vfib') return 'Fibrillating'
  const phase = api.phase.phase
  const avValves = id === 'tricuspid' || id === 'mitral'
  const open = avValves ? atrioventricularOpen(phase) : semilunarOpen(phase)
  return open > 0.35 ? 'Open' : 'Closed'
}

function AnatomyDetail({ api, part }: { api: SimulationApi; part: AnatomyPart }) {
  const metrics = part.metrics(api.vitals)
  const oxygenLabel =
    part.oxygen === 'oxygenated'
      ? 'Oxygenated'
      : part.oxygen === 'deoxygenated'
        ? 'Deoxygenated'
        : 'Electrical'
  const oxygenColor =
    part.oxygen === 'oxygenated'
      ? 'text-crimson border-crimson/30 bg-crimson/10'
      : part.oxygen === 'deoxygenated'
        ? 'text-sky border-sky/30 bg-sky/10'
        : 'text-gold border-gold/30 bg-gold/10'

  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-steel">
            {part.category} · {part.short}
          </div>
          <h3 className="mt-1 text-[18px] font-semibold tracking-tight text-slate-50">{part.name}</h3>
        </div>
        <span className={`rounded-full border px-2 py-0.5 text-[8px] font-semibold uppercase tracking-wider ${oxygenColor}`}>
          {oxygenLabel}
        </span>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-mist">{part.description}</p>

      <div className="mt-3 rounded-lg border border-line/80 bg-ink/40 px-3 py-2">
        <div className="text-[8px] uppercase tracking-[0.14em] text-steel">Functional role</div>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-300">{part.role}</p>
      </div>

      <div className="mt-3 space-y-1.5">
        {metrics.map((metric) => (
          <div key={metric.label} className="flex items-baseline justify-between gap-2 border-b border-line/50 pb-1.5">
            <span className="text-[10px] text-steel">{metric.label}</span>
            <span className="font-mono text-[11px] text-slate-100">
              {metric.value}
              {metric.unit ? <span className="ml-1 text-[8px] text-steel">{metric.unit}</span> : null}
            </span>
          </div>
        ))}
        {part.category === 'Valve' ? (
          <div className="flex items-baseline justify-between gap-2 border-b border-line/50 pb-1.5">
            <span className="text-[10px] text-steel">Leaflet state</span>
            <span className="font-mono text-[11px] text-mint">{valveState(api, part.id)}</span>
          </div>
        ) : null}
      </div>

      <div className="mt-4 pt-3">
        <div className="text-[8px] uppercase tracking-[0.14em] text-steel">Reference range</div>
        <p className="mt-1 font-mono text-[9px] leading-relaxed text-steel">{part.normal}</p>
      </div>
    </div>
  )
}

function CardiacCycleStrip({ api }: { api: SimulationApi }) {
  if (api.vitals.rhythm === 'vfib') {
    return (
      <div className="mt-3 rounded-lg border border-crimson/25 bg-crimson/[0.06] px-3 py-2">
        <div className="font-mono text-[8px] uppercase tracking-widest text-crimson">Mechanical cycle</div>
        <p className="mt-1 text-[9px] leading-relaxed text-steel">
          No coordinated systole. Ventricular myocytes fibrillate and stroke volume is zero.
        </p>
      </div>
    )
  }

  const phases = [
    { label: 'Isovolumic contraction', width: 5, color: '#ff9f43' },
    { label: 'Ejection', width: 28, color: '#ff5d6f' },
    { label: 'Isovolumic relaxation', width: 9, color: '#a78bfa' },
    { label: 'Diastolic filling', width: 44, color: '#58c8f5' },
    { label: 'Atrial systole', width: 14, color: '#ffd166' },
  ]
  const phase = api.phase.phase
  const av = atrioventricularOpen(phase)
  const sl = semilunarOpen(phase)

  return (
    <div className="mt-3 border-t border-line/70 pt-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[8px] uppercase tracking-widest text-steel">Mechanical cycle</span>
        <span className="font-mono text-[8px] text-mint">{Math.round(phase * 100)}%</span>
      </div>
      <div className="relative mt-2 flex h-1.5 overflow-hidden rounded-full bg-line">
        {phases.map((item) => (
          <span key={item.label} style={{ width: `${item.width}%`, background: item.color }} />
        ))}
        <span
          className="absolute top-1/2 h-3 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_2px_rgba(255,255,255,0.55)]"
          style={{ left: `${phase * 100}%` }}
        />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1">
        {[
          { label: 'Tricuspid', open: av },
          { label: 'Mitral', open: av },
          { label: 'Aortic', open: sl },
          { label: 'Pulmonary', open: sl },
        ].map((valve) => (
          <div key={valve.label} className="flex items-center justify-between text-[8px]">
            <span className="text-steel">{valve.label}</span>
            <span className={valve.open > 0.35 ? 'text-mint' : 'text-steel/80'}>
              {valve.open > 0.35 ? 'OPEN' : 'CLOSED'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function HeartPanel({ api }: { api: SimulationApi }) {
  const [selected, setSelected] = useState(DEFAULT_ANATOMY)
  const [hovered, setHovered] = useState<string | null>(null)
  const activeId = hovered ?? selected
  const part = ANATOMY_BY_ID[activeId] ?? ANATOMY_BY_ID[DEFAULT_ANATOMY]

  const handleSelect = useCallback((id: string) => setSelected(id), [])
  const handleHover = useCallback((id: string | null) => setHovered(id), [])

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-4 py-3">
        <div>
          <Eyebrow>Cardiac cross-section</Eyebrow>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-steel">
            <span>{phaseLabel(api)}</span>
            <span className="h-1 w-1 rounded-full bg-steel/50" />
            <span className="font-mono text-[9px] uppercase tracking-wider">
              {Math.round(api.vitals.hr)} bpm
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[9px] uppercase tracking-wider text-steel">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#c93b49]" /> Oxygenated
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2f8fbd]" /> Deoxygenated
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gold" /> Conduction
          </span>
        </div>
      </div>

      <div className="grid min-[900px]:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative flex min-h-[420px] items-center justify-center px-2 py-2">
          <HeartScene
            engine={api.engine}
            selected={selected}
            hovered={hovered}
            onSelect={handleSelect}
            onHover={handleHover}
          />
          <div className="pointer-events-none absolute bottom-3 left-4 font-mono text-[8px] uppercase tracking-[0.16em] text-steel/70">
            Hover to explore · click to lock
          </div>
        </div>

        <div className="border-t border-line/80 p-4 lg:border-l lg:border-t-0">
          <AnatomyDetail api={api} part={part} />
          <div className="mt-4 border-t border-line/70 pt-3">
            <div className="text-[8px] uppercase tracking-[0.14em] text-steel">Structure index</div>
            <div className="mt-2 flex flex-wrap gap-1">
              {ANATOMY_PARTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item.id)}
                  onPointerEnter={() => setHovered(item.id)}
                  onPointerLeave={() => setHovered(null)}
                  className={`rounded border px-1.5 py-1 font-mono text-[8px] uppercase tracking-wide transition-colors ${
                    selected === item.id
                      ? 'border-mint/40 bg-mint/10 text-mint'
                      : 'border-line/70 text-steel hover:border-line hover:text-slate-200'
                  }`}
                >
                  {item.short}
                </button>
              ))}
            </div>
            <CardiacCycleStrip api={api} />
          </div>
        </div>
      </div>
    </Panel>
  )
}
