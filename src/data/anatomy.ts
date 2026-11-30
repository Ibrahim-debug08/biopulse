import type { Vitals } from '../sim/types'

export type AnatomyCategory = 'Chamber' | 'Valve' | 'Vessel' | 'Conduction'

export interface Metric {
  label: string
  value: string
  unit?: string
}

export interface AnatomyPart {
  id: string
  name: string
  short: string
  category: AnatomyCategory
  oxygen: 'oxygenated' | 'deoxygenated' | 'none'
  role: string
  description: string
  normal: string
  metrics: (v: Vitals) => Metric[]
}

const round = (n: number) => Math.round(n)

export const ANATOMY_PARTS: AnatomyPart[] = [
  {
    id: 'ra',
    name: 'Right Atrium',
    short: 'RA',
    category: 'Chamber',
    oxygen: 'deoxygenated',
    role: 'Receives systemic venous return and primes the right ventricle.',
    description:
      'A thin-walled reservoir fed by the superior and inferior vena cavae. It delivers the atrial kick through the tricuspid valve and contains the natural pacemaker, the SA node.',
    normal: 'Pressure 2–6 mmHg · O₂ sat ≈ 75%',
    metrics: (v) => [
      { label: 'Mean pressure', value: `${round(2 + v.preload * 3)}`, unit: 'mmHg' },
      { label: 'Venous return', value: `${(v.co * 0.98).toFixed(1)}`, unit: 'L/min' },
      { label: 'Volume', value: `${round(65 * v.preload)}`, unit: 'mL' },
    ],
  },
  {
    id: 'rv',
    name: 'Right Ventricle',
    short: 'RV',
    category: 'Chamber',
    oxygen: 'deoxygenated',
    role: 'Pumps venous blood into the low-pressure pulmonary circulation.',
    description:
      'A crescent-shaped, thin-walled pump. It generates only ~25 mmHg, enough to drive blood through the lungs. Its output must match the left ventricle, but at one-fifth of the pressure.',
    normal: 'Pressure 15–30 / 2–8 mmHg',
    metrics: (v) => {
      const sys = Math.min(45, 16 + v.co * 2)
      return [
        { label: 'Systolic', value: `${round(sys)}`, unit: 'mmHg' },
        { label: 'Diastolic', value: `${round(2 + v.preload * 3)}`, unit: 'mmHg' },
        { label: 'Stroke volume', value: `${round(v.sv)}`, unit: 'mL' },
      ]
    },
  },
  {
    id: 'la',
    name: 'Left Atrium',
    short: 'LA',
    category: 'Chamber',
    oxygen: 'oxygenated',
    role: 'Collects pulmonary venous blood and completes left ventricular filling.',
    description:
      'Receives four pulmonary veins. Its contraction contributes roughly 20% of left ventricular filling. In atrial fibrillation this atrial kick is lost and pulmonary venous pressure can rise.',
    normal: 'Mean pressure 6–12 mmHg · O₂ sat ≈ 98%',
    metrics: (v) => [
      {
        label: 'Mean pressure',
        value: `${round(6 + v.preload * 4 + (v.rhythm === 'afib' ? 2 : 0))}`,
        unit: 'mmHg',
      },
      { label: 'Atrial kick', value: v.rhythm === 'afib' ? 'Absent' : 'Present' },
      { label: 'Sat', value: `${round(v.spo2)}`, unit: '%' },
    ],
  },
  {
    id: 'lv',
    name: 'Left Ventricle',
    short: 'LV',
    category: 'Chamber',
    oxygen: 'oxygenated',
    role: 'Generates systemic pressure and drives cardiac output.',
    description:
      'The thickest chamber, with a spiral muscle architecture. It ejects into the aorta against systemic afterload. Its stroke volume multiplied by heart rate is the cardiac output.',
    normal: 'Pressure 100–140 / 5–12 mmHg · EF 55–70%',
    metrics: (v) => [
      { label: 'Systolic', value: `${round(v.sbp)}`, unit: 'mmHg' },
      { label: 'Diastolic', value: `${round(v.dbp)}`, unit: 'mmHg' },
      { label: 'Output', value: `${v.co.toFixed(1)}`, unit: 'L/min' },
    ],
  },
  {
    id: 'tricuspid',
    name: 'Tricuspid Valve',
    short: 'TV',
    category: 'Valve',
    oxygen: 'deoxygenated',
    role: 'Guards the RA–RV junction; prevents backflow during systole.',
    description:
      'A three-leaflet atrioventricular valve. It opens during diastole and closes at the start of ventricular contraction, producing the first heart sound with the mitral valve.',
    normal: 'Orifice 4–6 cm² · Mean gradient < 2 mmHg',
    metrics: (v) => [
      { label: 'Flow', value: `${(v.co * 0.98).toFixed(1)}`, unit: 'L/min' },
      { label: 'Gradient', value: `${(1 + (1 - v.preload) * 1.5).toFixed(1)}`, unit: 'mmHg' },
      { label: 'Leaflets', value: '3' },
    ],
  },
  {
    id: 'mitral',
    name: 'Mitral Valve',
    short: 'MV',
    category: 'Valve',
    oxygen: 'oxygenated',
    role: 'Guards the LA–LV junction and maintains forward filling.',
    description:
      'A two-leaflet valve anchored by chordae tendineae and papillary muscles. Closure prevents systolic backflow into the left atrium and contributes to the first heart sound.',
    normal: 'Orifice 4–6 cm² · Mean gradient < 2 mmHg',
    metrics: (v) => [
      { label: 'Flow', value: `${v.co.toFixed(1)}`, unit: 'L/min' },
      { label: 'Gradient', value: `${(1 + (1 - v.preload) * 2).toFixed(1)}`, unit: 'mmHg' },
      { label: 'Leaflets', value: '2' },
    ],
  },
  {
    id: 'aortic_valve',
    name: 'Aortic Valve',
    short: 'AV',
    category: 'Valve',
    oxygen: 'oxygenated',
    role: 'Controls ejection from the LV into the aorta.',
    description:
      'A three-cusped semilunar valve. It opens during ventricular ejection and snaps closed at end-systole, creating the dicrotic notch and the second heart sound.',
    normal: 'Orifice 3–4 cm² · Peak velocity < 2 m/s',
    metrics: (v) => [
      { label: 'Systolic gradient', value: `${round(2 + v.afterload * 3)}`, unit: 'mmHg' },
      { label: 'Peak pressure', value: `${round(v.sbp)}`, unit: 'mmHg' },
      { label: 'Flow', value: `${v.co.toFixed(1)}`, unit: 'L/min' },
    ],
  },
  {
    id: 'pulmonary_valve',
    name: 'Pulmonary Valve',
    short: 'PV',
    category: 'Valve',
    oxygen: 'deoxygenated',
    role: 'Prevents backflow from the pulmonary artery into the RV.',
    description:
      'A three-cusped semilunar valve between the right ventricular outflow tract and the pulmonary trunk. It works at low pressure and closes just after the aortic valve.',
    normal: 'Orifice 3–4 cm² · Peak velocity < 1.5 m/s',
    metrics: (v) => [
      { label: 'Peak pressure', value: `${round(16 + v.co * 2)}`, unit: 'mmHg' },
      { label: 'Flow', value: `${(v.co * 0.98).toFixed(1)}`, unit: 'L/min' },
      { label: 'Leaflets', value: '3' },
    ],
  },
  {
    id: 'aorta',
    name: 'Aorta',
    short: 'AO',
    category: 'Vessel',
    oxygen: 'oxygenated',
    role: 'Delivers oxygenated blood to the systemic circulation.',
    description:
      'The largest artery. Its elastic wall stores energy during systole and recoils during diastole, smoothing the arterial pressure wave and sustaining coronary perfusion.',
    normal: 'Pressure 120/80 mmHg · O₂ sat ≈ 98%',
    metrics: (v) => [
      { label: 'Pressure', value: `${round(v.sbp)}/${round(v.dbp)}`, unit: 'mmHg' },
      { label: 'Mean', value: `${round(v.map)}`, unit: 'mmHg' },
      { label: 'Wall tension', value: v.afterload < 0.9 ? 'Reduced' : 'Normal' },
    ],
  },
  {
    id: 'pulmonary_artery',
    name: 'Pulmonary Artery',
    short: 'PA',
    category: 'Vessel',
    oxygen: 'deoxygenated',
    role: 'Carries deoxygenated blood from the RV to the lungs.',
    description:
      'The main pulmonary trunk divides into left and right branches. It is the only artery in the adult body that carries deoxygenated blood and operates at low pressure.',
    normal: 'Pressure 15–30 / 5–12 mmHg',
    metrics: (v) => [
      {
        label: 'Pressure',
        value: `${round(Math.min(45, 16 + v.co * 2))}/${round(6 + v.co * 0.4)}`,
        unit: 'mmHg',
      },
      { label: 'Flow', value: `${(v.co * 0.98).toFixed(1)}`, unit: 'L/min' },
      { label: 'Vascular resistance', value: 'Low' },
    ],
  },
  {
    id: 'svc',
    name: 'Vena Cavae',
    short: 'SVC / IVC',
    category: 'Vessel',
    oxygen: 'deoxygenated',
    role: 'Return systemic venous blood to the right atrium.',
    description:
      'The superior and inferior vena cavae drain the upper and lower body. Their pressure is the central venous pressure and is a key determinant of right-heart preload.',
    normal: 'CVP 2–8 mmHg · O₂ sat ≈ 70–75%',
    metrics: (v) => [
      { label: 'Central venous', value: `${round(2 + v.preload * 3)}`, unit: 'mmHg' },
      { label: 'Return', value: `${(v.co * 0.98).toFixed(1)}`, unit: 'L/min' },
      { label: 'Sat', value: '75', unit: '%' },
    ],
  },
  {
    id: 'pulmonary_veins',
    name: 'Pulmonary Veins',
    short: 'PVs',
    category: 'Vessel',
    oxygen: 'oxygenated',
    role: 'Return freshly oxygenated blood from the lungs to the left atrium.',
    description:
      'Four venous trunks enter the left atrium posteriorly. They carry oxygenated blood and are the usual source of atrial fibrillation triggers at their ostia.',
    normal: 'Pressure 8–12 mmHg · O₂ sat ≈ 98%',
    metrics: (v) => [
      { label: 'Mean pressure', value: `${round(8 + v.preload * 2)}`, unit: 'mmHg' },
      { label: 'Sat', value: `${round(v.spo2)}`, unit: '%' },
      { label: 'Branches', value: '4' },
    ],
  },
  {
    id: 'sa_node',
    name: 'Sinoatrial Node',
    short: 'SA',
    category: 'Conduction',
    oxygen: 'none',
    role: 'The heart’s primary pacemaker.',
    description:
      'A cluster of spontaneously depolarising cells in the upper right atrium. Sympathetic tone accelerates its firing; vagal tone slows it. It sets the sinus rate (60–100 bpm).',
    normal: 'Automaticity 60–100 bpm · conduction to atria',
    metrics: (v) => [
      {
        label: 'Firing rate',
        value: v.rhythm === 'vfib' ? '—' : `${round(v.hr)}`,
        unit: 'bpm',
      },
      { label: 'Autonomic drive', value: v.contractility > 1.1 ? 'Sympathetic' : 'Balanced' },
      { label: 'O₂ demand', value: 'Moderate' },
    ],
  },
  {
    id: 'av_node',
    name: 'Atrioventricular Node',
    short: 'AV',
    category: 'Conduction',
    oxygen: 'none',
    role: 'Delays the impulse, protecting the ventricles from rapid atrial rates.',
    description:
      'The only normal electrical gateway from atria to ventricles. Its slow conduction creates the PR interval. Vagal tone increases the delay; sympathetic tone shortens it.',
    normal: 'PR 120–200 ms · AV nodal block ≤ 1:1',
    metrics: (v) => [
      { label: 'PR interval', value: `${round(v.prSec * 1000)}`, unit: 'ms' },
      {
        label: 'Conduction',
        value: v.prSec > 0.2 ? 'Delayed' : v.rhythm === 'afib' ? 'Variable / hidden' : '1:1',
      },
      { label: 'Refractory period', value: `${round(260 - v.hr * 0.8)}`, unit: 'ms' },
    ],
  },
  {
    id: 'his_bundle',
    name: 'Bundle of His',
    short: 'HIS',
    category: 'Conduction',
    oxygen: 'none',
    role: 'Carries the electrical impulse into the ventricular septum.',
    description:
      'A short bundle of specialised fibres that penetrates the fibrous skeleton of the heart and divides into right and left bundle branches, delivering the impulse to the Purkinje system.',
    normal: 'Conduction velocity ≈ 1 m/s',
    metrics: () => [
      { label: 'Velocity', value: '1', unit: 'm/s' },
      { label: 'Branches', value: '2' },
      { label: 'Escape rate', value: '40–60', unit: 'bpm' },
    ],
  },
  {
    id: 'purkinje',
    name: 'Purkinje Fibres',
    short: 'PKJ',
    category: 'Conduction',
    oxygen: 'none',
    role: 'Rapidly activate both ventricles in a coordinated sequence.',
    description:
      'A fast-conducting network fanning through the ventricular myocardium. Rapid, simultaneous activation produces a narrow QRS and effective, synchronised contraction.',
    normal: 'Velocity 2–4 m/s · QRS < 120 ms',
    metrics: (v) => [
      { label: 'Velocity', value: '2–4', unit: 'm/s' },
      { label: 'QRS duration', value: v.rhythm === 'vfib' ? 'Chaotic' : '86', unit: 'ms' },
      { label: 'Ventricular rate', value: v.rhythm === 'vfib' ? '0' : `${round(v.hr)}` },
    ],
  },
]

export const ANATOMY_BY_ID = Object.fromEntries(
  ANATOMY_PARTS.map((part) => [part.id, part]),
) as Record<string, AnatomyPart>

export const DEFAULT_ANATOMY = 'lv'
