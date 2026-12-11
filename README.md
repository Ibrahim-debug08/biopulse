# BioPulse

Interactive cardiovascular and electrophysiology simulator. Live heart cross-section with conduction
system and blood flow, ICU monitor with synthesised ECG / arterial pressure / plethysmogram, autonomic
and pharmacological controls, six rhythm pathways, and a scored clinical case challenge.

Live demo: https://ibrahim-debug08.github.io/biopulse/

## Stack

Vite · React · TypeScript · Tailwind CSS v4 · SVG + Canvas · Vitest

## Run

```bash
npm install
npm run dev      # dev server
npm run build    # type-check + production build
npm test         # unit tests
```

## Model

- `src/sim/physiology.ts` — haemodynamics, cardiac output, oxygen saturation.
- `src/sim/rhythm.ts` — deterministic beat scheduling, cardiac phase, valve timing.
- `src/sim/ecg.ts` — P-QRS-T, arterial and pulse-oximetry waveform synthesis.
- `src/sim/engine.ts` — simulation clock and snapshot distribution.
- `src/data/` — anatomy metadata and clinical quiz cases.

Educational simulation only. Not for clinical decision-making.
