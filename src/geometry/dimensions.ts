import type { CameraPresetId, CuletType, PartId, SeatType } from '../types/dac';
import { CULET_SPECS } from '../physics/rubyScale';

/**
 * Physical scale: 1 Three.js world unit = 10.0 mm
 *   1.000 u = 10 mm
 *   0.100 u = 1 mm
 *   0.010 u = 100 µm
 *   0.001 u = 10 µm
 */
export const MM_PER_UNIT = 10.0;

export const DIM = {
  // —— Symmetric Mao-Bell / BX90 Cell Body (48 mm OD × 32.4 mm H) ——
  bodyOuterR: 2.4, // 48.0 mm OD
  bodyBoreR: 1.46, // 29.2 mm inner bore
  pistonOuterR: 1.44, // 28.8 mm precision slip fit
  bodyBottomY: -1.62,
  barrelTopY: 0.88,
  pistonFlangeBottomY: 0.96,
  pistonTopY: 1.62,
  chamberHalfH: 0.26, // open side-access cavity between lower & upper seat blocks

  // —— Drive Screws (4 × M4 on Ø 38.8 mm BCD) & Belleville Washers ——
  boltCircleR: 1.94,
  screwAngles: [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75] as const,
  screwShaftR: 0.105,
  screwHeadR: 0.195,
  screwHeadH: 0.22,
  bellevilleOuterR: 0.245,
  bellevilleInnerR: 0.115,
  bellevilleCount: 6,
  guidePinAngles: [0, Math.PI] as const,
  guidePinR: 0.085,
  guidePinCircleR: 1.72,

  // —— Tungsten Carbide (WC-Co) Backing Seats ——
  seatOuterR: 0.64, // 12.8 mm OD
  seatH: 0.44, // 4.4 mm thickness
  seatPocketClearance: 0.008,

  // —— Type IIa 16-Facet Diamond Anvils (Boehler-Almax / Drukker) ——
  diamondGirdleR: 0.19, // 3.8 mm Ø
  diamondTableR_BA: 0.155, // 3.1 mm Ø (Boehler-Almax conical backing)
  diamondTableR_Flat: 0.176, // 3.52 mm Ø (Standard flat Drukker)
  diamondH: 0.215, // 2.15 mm height -> full 70° unobstructed cone!
  diamondFacets: 16,

  // —— Pre-Indented Rhenium (Re) Gasket ——
  gasketOuterR: 0.34, // 6.8 mm Ø foil disc
  gasketOuterT: 0.025, // 250 µm unindented foil thickness

  // —— Synchrotron XRD Area Detector ——
  detectorY: -2.42,
  detectorOuterR: 1.52,
  detectorInnerR: 0.12, // central beamstop shadow
} as const;

export function culetRadii(culetType: CuletType): {
  flatR: number;
  outerR: number;
  bevelH: number;
} {
  const spec = CULET_SPECS[culetType];
  // Convert µm diameter -> world radius (1 u = 10,000 µm)
  const flatR = spec.flatDiameterUm / 20000;
  const outerR = spec.outerDiameterUm / 20000;
  const bevelRad = (spec.bevelDeg * Math.PI) / 180;
  const bevelH = Math.max(0, outerR - flatR) * Math.tan(bevelRad);
  return { flatR, outerR, bevelH };
}

/** Dynamic chamber thickness (world units) between opposing diamond culets */
export function culetGapWorld(pressureGPa: number, culetType: CuletType): number {
  const spec = CULET_SPECS[culetType];
  const pNorm = Math.min(1, Math.max(0, pressureGPa) / 200);
  // Nonlinear Birch-like asymptotic thinning under compression
  const frac = 1 - Math.pow(1 - pNorm, 1.85);
  const gapUm = spec.initialGapUm - (spec.initialGapUm - spec.minGapUm) * frac;
  return gapUm / 10000;
}

export function culetGapUm(pressureGPa: number, culetType: CuletType): number {
  return culetGapWorld(pressureGPa, culetType) * 10000;
}

/** Laser-drilled sample chamber radius (subtly contracts under pressure) */
export function sampleChamberRadius(pressureGPa: number, culetType: CuletType): number {
  const { flatR } = culetRadii(culetType);
  const baseFactor = culetType === '50-300-megabar' ? 0.56 : 0.48;
  const pNorm = Math.min(1, Math.max(0, pressureGPa) / 200);
  // Radial gasket flow narrows chamber by ~16% from 0 -> 200 GPa
  return flatR * baseFactor * (1 - 0.16 * Math.pow(pNorm, 0.85));
}

/** Screw advancement & Belleville spring compression stroke (0..0.068 u = 0..0.68 mm) */
export function screwAdvanceWorld(pressureGPa: number): number {
  const pNorm = Math.min(1, Math.max(0, pressureGPa) / 200);
  return 0.068 * Math.pow(pNorm, 0.78);
}

/** Seat vertical Y anchor (table side) for upper half (lower is negated) */
export function seatTableY(pressureGPa: number, culetType: CuletType): number {
  return culetGapWorld(pressureGPa, culetType) * 0.5 + DIM.diamondH;
}

/** Piston baseline displacement following upper anvil closure */
export function pistonDisplacementY(pressureGPa: number, culetType: CuletType): number {
  const gap0 = culetGapWorld(0, culetType);
  const gapNow = culetGapWorld(pressureGPa, culetType);
  return -(gap0 - gapNow) * 0.5;
}

/** Smooth cubic easing for staged directional assembly explosion */
function easeOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

export interface ExplosionOffsets {
  barrelY: number;
  pistonY: number;
  screwsY: number;
  bellevilleY: number;
  lowerSeatY: number;
  upperSeatY: number;
  lowerDiamondY: number;
  upperDiamondY: number;
  gasketY: number;
  detectorY: number;
}

/** Clean coaxial directional explosion separating every functional layer */
export function computeExplosionOffsets(explosion: number): ExplosionOffsets {
  const e = easeOutCubic(explosion);
  return {
    barrelY: -1.45 * e,
    pistonY: 1.65 * e,
    screwsY: 2.35 * e,
    bellevilleY: 1.98 * e,
    lowerSeatY: -0.78 * e,
    upperSeatY: 0.78 * e,
    lowerDiamondY: -0.24 * e,
    upperDiamondY: 0.24 * e,
    gasketY: 0,
    detectorY: -1.55 * e,
  };
}

/** Exact 3D anchor points for publication smart leader-line callouts */
export interface CalloutAnchorSpec {
  id: PartId;
  position: [number, number, number];
  sideHint: 'left' | 'right';
  requiresLaser?: boolean;
  requiresXrd?: boolean;
}

export function getCalloutAnchors(
  pressureGPa: number,
  culetType: CuletType,
  seatType: SeatType,
  explosion: number,
): CalloutAnchorSpec[] {
  const exp = computeExplosionOffsets(explosion);
  const gapHalf = culetGapWorld(pressureGPa, culetType) * 0.5;
  const tableY = seatTableY(pressureGPa, culetType);
  const chamberR = sampleChamberRadius(pressureGPa, culetType);
  const pShift = pistonDisplacementY(pressureGPa, culetType);
  const advance = screwAdvanceWorld(pressureGPa);
  const stackH = 0.025 * DIM.bellevilleCount - advance;

  return [
    {
      id: 'piston',
      position: [-2.05, 1.32 + pShift + exp.pistonY, -0.18],
      sideHint: 'left',
    },
    {
      id: 'drive-screws',
      position: [-1.37, DIM.pistonTopY + pShift + stackH + DIM.screwHeadH * 0.72 + exp.screwsY, -1.37],
      sideHint: 'left',
    },
    {
      id: 'belleville',
      position: [1.37, DIM.pistonTopY + pShift + stackH * 0.5 + exp.bellevilleY, -1.37],
      sideHint: 'right',
    },
    {
      id: 'cell-body',
      position: [-2.38, -0.84 + exp.barrelY, -0.15],
      sideHint: 'left',
    },
    {
      id: 'wc-seats',
      position: [0.56, tableY + (seatType === 'boehler-almax' ? 0.16 : 0.22) + exp.upperSeatY, -0.06],
      sideHint: 'right',
    },
    {
      id: 'diamonds',
      position: [0.15, gapHalf + DIM.diamondH * 0.56 + exp.upperDiamondY, 0.05],
      sideHint: 'right',
    },
    {
      id: 'gasket',
      position: [-DIM.gasketOuterR * 0.84, 0.004 + exp.gasketY, -0.04],
      sideHint: 'left',
    },
    {
      id: 'sample-chamber',
      position: [chamberR * 0.35, 0, 0.01],
      sideHint: 'right',
    },
    {
      id: 'ruby',
      position: [-chamberR * 0.62, 0.001, chamberR * 0.26],
      sideHint: 'left',
    },
    {
      id: 'laser-beams',
      position: [0.18, 1.88 + exp.pistonY * 0.45, 0.05],
      sideHint: 'right',
      requiresLaser: true,
    },
    {
      id: 'xrd-cones',
      position: [0.5, -1.96 + exp.detectorY * 0.72, 0.12],
      sideHint: 'right',
      requiresXrd: true,
    },
  ];
}

export interface CameraPresetConfig {
  id: CameraPresetId;
  labelEn: string;
  labelZh: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  orthoZoom: number;
  recommendedCutaway?: 'none' | 'quarter' | 'half';
  recommendedExplosion?: number;
  recommendedProjection?: 'perspective' | 'orthographic';
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  'cutaway-34': {
    id: 'cutaway-34',
    labelEn: '3/4 Cutaway',
    labelZh: '3/4 剖视',
    position: [10.4, 4.9, 11.2],
    target: [0, 0.12, 0],
    fov: 28,
    orthoZoom: 84,
    recommendedCutaway: 'quarter',
    recommendedExplosion: 0,
    recommendedProjection: 'perspective',
  },
  'full-cell': {
    id: 'full-cell',
    labelEn: 'Full Cell',
    labelZh: '完整腔体',
    position: [10.6, 5.1, 11.4],
    target: [0, 0.12, 0],
    fov: 28,
    orthoZoom: 82,
    recommendedCutaway: 'none',
    recommendedExplosion: 0,
    recommendedProjection: 'perspective',
  },
  'culet-core': {
    id: 'culet-core',
    labelEn: 'Culet Core',
    labelZh: '砧面核心',
    position: [0.72, 0.22, 0.78],
    target: [0, 0, 0],
    fov: 25,
    orthoZoom: 1120,
    recommendedCutaway: 'quarter',
    recommendedExplosion: 0,
    recommendedProjection: 'perspective',
  },
  'cross-section': {
    id: 'cross-section',
    labelEn: 'Cross-Section',
    labelZh: '正交纵剖',
    position: [0, 0.14, 14.5],
    target: [0, 0.14, 0],
    fov: 26,
    orthoZoom: 86,
    recommendedCutaway: 'half',
    recommendedExplosion: 0,
    recommendedProjection: 'orthographic',
  },
  exploded: {
    id: 'exploded',
    labelEn: 'Exploded',
    labelZh: '轴向爆炸',
    position: [13.8, 5.6, 14.8],
    target: [0, 0.36, 0],
    fov: 30,
    orthoZoom: 50,
    recommendedCutaway: 'quarter',
    recommendedExplosion: 0.82,
    recommendedProjection: 'perspective',
  },
  'axial-optical': {
    id: 'axial-optical',
    labelEn: 'Axial Optical',
    labelZh: '轴向光路',
    position: [0.0, 14.8, 0.62],
    target: [0, 0, 0],
    fov: 26,
    orthoZoom: 96,
    recommendedCutaway: 'none',
    recommendedExplosion: 0,
    recommendedProjection: 'perspective',
  },
};

export const CAMERA_PRESET_ORDER: CameraPresetId[] = [
  'cutaway-34',
  'full-cell',
  'culet-core',
  'cross-section',
  'exploded',
  'axial-optical',
];
