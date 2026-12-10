import type { CuletType, MediumType, RubyScaleId } from '../types/dac';

export interface RubyScaleParams {
  id: RubyScaleId;
  name: string;
  citation: string;
  A: number; // GPa
  B: number; // dimensionless exponent
  lambda0: number; // nm (R1 ambient)
  r2Split0: number; // nm (R1 - R2 at ambient)
}

export const RUBY_SCALES: Record<RubyScaleId, RubyScaleParams> = {
  ruby2020: {
    id: 'ruby2020',
    name: 'Ruby2020',
    citation: 'Shen et al., High Press. Res. 40, 299 (2020)',
    A: 1870,
    B: 5.63,
    lambda0: 694.25,
    r2Split0: 1.44,
  },
  mao1986: {
    id: 'mao1986',
    name: 'Mao et al. (1986)',
    citation: 'Mao, Xu & Bell, JGR 91, 4673 (1986)',
    A: 1904,
    B: 7.665,
    lambda0: 694.24,
    r2Split0: 1.44,
  },
  dewaele2008: {
    id: 'dewaele2008',
    name: 'Dewaele et al. (2008)',
    citation: 'Dewaele et al., PRB 78, 104102 (2008)',
    A: 1920,
    B: 9.61,
    lambda0: 694.24,
    r2Split0: 1.44,
  },
};

export interface MediumMeta {
  id: MediumType;
  labelEn: string;
  labelZh: string;
  hydrostaticLimitGPa: number;
  quasiLimitGPa: number;
  color: string;
  opacity: number;
  noteEn: string;
}

export const MEDIUM_INFO: Record<MediumType, MediumMeta> = {
  He: {
    id: 'He',
    labelEn: 'Helium (He)',
    labelZh: '液氦/高压氦 (He)',
    hydrostaticLimitGPa: 23.0,
    quasiLimitGPa: 50.0,
    color: '#bae6fd',
    opacity: 0.18,
    noteEn: 'Best hydrostatic PTM; solidifies at 11.5 GPa, quasi-hydrostatic >23 GPa',
  },
  Ne: {
    id: 'Ne',
    labelEn: 'Neon (Ne)',
    labelZh: '高压氖 (Ne)',
    hydrostaticLimitGPa: 15.0,
    quasiLimitGPa: 38.0,
    color: '#a5f3fc',
    opacity: 0.22,
    noteEn: 'Solidifies at 4.8 GPa; widely used for LH-DAC & synchrotron XRD',
  },
  'MeOH-EtOH': {
    id: 'MeOH-EtOH',
    labelEn: '4:1 MeOH:EtOH',
    labelZh: '4:1 甲醇:乙醇',
    hydrostaticLimitGPa: 10.5,
    quasiLimitGPa: 18.0,
    color: '#93c5fd',
    opacity: 0.28,
    noteEn: 'Classic liquid glass-transition PTM; sharp broadening above 10.5 GPa',
  },
  NaCl: {
    id: 'NaCl',
    labelEn: 'Sodium Chloride (NaCl)',
    labelZh: '氯化钠软固体 (NaCl)',
    hydrostaticLimitGPa: 2.0,
    quasiLimitGPa: 12.0,
    color: '#e2e8f0',
    opacity: 0.34,
    noteEn: 'Soft solid PTM & thermal insulator; B1→B2 transition at ~29 GPa',
  },
  KCl: {
    id: 'KCl',
    labelEn: 'Potassium Chloride (KCl)',
    labelZh: '氯化钾隔热介质 (KCl)',
    hydrostaticLimitGPa: 2.0,
    quasiLimitGPa: 14.0,
    color: '#f1f5f9',
    opacity: 0.35,
    noteEn: 'Standard LH-DAC thermal insulator & soft solid pressure medium',
  },
};

export type HydrostaticState = 'hydrostatic' | 'quasi' | 'non-hydrostatic';

export interface RubyReadout {
  scale: RubyScaleParams;
  pressureGPa: number;
  r1Nm: number;
  r2Nm: number;
  deltaR1Nm: number;
  r1r2SplitNm: number;
  fwhmNm: number;
  hydrostaticState: HydrostaticState;
  hydrostaticLimitGPa: number;
  /** Visual glow color hex shifting deeper crimson/infrared-red at high P */
  visualHex: string;
}

/**
 * Inverse ruby equation: P = (A/B) * [(lambda/lambda0)^B - 1]
 * => lambda = lambda0 * (1 + (B/A) * P)^(1/B)
 */
export function rubyLambdaFromPressure(
  pressureGPa: number,
  scaleId: RubyScaleId = 'ruby2020',
): number {
  const { A, B, lambda0 } = RUBY_SCALES[scaleId];
  const p = Math.max(0, pressureGPa);
  return lambda0 * Math.pow(1 + (B / A) * p, 1 / B);
}

/** Forward equation: pressure in GPa from measured R1 wavelength (nm) */
export function pressureFromRubyLambda(
  lambdaNm: number,
  scaleId: RubyScaleId = 'ruby2020',
): number {
  const { A, B, lambda0 } = RUBY_SCALES[scaleId];
  if (lambdaNm <= lambda0) return 0;
  return (A / B) * (Math.pow(lambdaNm / lambda0, B) - 1);
}

/** Compute full ruby fluorescence spectrum diagnostics including non-hydrostatic stress effects */
export function computeRubyReadout(
  pressureGPa: number,
  scaleId: RubyScaleId,
  medium: MediumType,
): RubyReadout {
  const scale = RUBY_SCALES[scaleId];
  const med = MEDIUM_INFO[medium];
  const p = Math.max(0, pressureGPa);

  const r1Nm = rubyLambdaFromPressure(p, scaleId);
  const deltaR1Nm = r1Nm - scale.lambda0;

  // Non-hydrostatic excess pressure above medium's hydrostatic limit
  const excess = Math.max(0, p - med.hydrostaticLimitGPa);
  const stressFactor = excess / (excess + 28); // saturating non-hydrostatic deviatoric factor

  // R1-R2 splitting slightly decreases under hydrostatic load, then widens/anomalously splits under uniaxial deviatoric stress
  const hydrostaticSplit = Math.max(1.18, scale.r2Split0 - 0.0022 * Math.min(p, med.hydrostaticLimitGPa));
  const deviatoricSplitBoost = excess > 0 ? 0.55 * Math.pow(excess / 35, 0.85) : 0;
  const r1r2SplitNm = Math.min(3.4, hydrostaticSplit + deviatoricSplitBoost);
  const r2Nm = r1Nm - r1r2SplitNm;

  // Intrinsic ambient FWHM ~ 0.65 nm; non-hydrostatic broadening increases markedly above limit
  const fwhmNm = 0.68 + 0.004 * Math.min(p, med.hydrostaticLimitGPa) + 2.4 * stressFactor + 0.012 * excess;

  let hydrostaticState: HydrostaticState = 'hydrostatic';
  if (p > med.quasiLimitGPa) {
    hydrostaticState = 'non-hydrostatic';
  } else if (p > med.hydrostaticLimitGPa) {
    hydrostaticState = 'quasi';
  }

  // Visual fluorescence tint: 694 nm bright ruby crimson -> 750+ nm deep dark-garnet crimson
  const shiftFrac = Math.min(1, deltaR1Nm / 55);
  const r = Math.round(238 - 72 * shiftFrac);
  const g = Math.round(28 - 22 * shiftFrac);
  const b = Math.round(78 - 64 * shiftFrac);
  const visualHex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;

  return {
    scale,
    pressureGPa: p,
    r1Nm,
    r2Nm,
    deltaR1Nm,
    r1r2SplitNm,
    fwhmNm,
    hydrostaticState,
    hydrostaticLimitGPa: med.hydrostaticLimitGPa,
    visualHex,
  };
}

/** Pseudo-Voigt line profile for crisp realistic ruby R1/R2 peaks */
export function evaluateRubySpectrum(
  lambdaNm: number,
  r1Nm: number,
  r2Nm: number,
  fwhmNm: number,
  hydrostaticState: HydrostaticState,
): number {
  const gamma = Math.max(0.25, fwhmNm * 0.5);
  const sigma = gamma / Math.sqrt(2 * Math.LN2);

  // Under severe non-hydrostatic stress, Gaussian inhomogeneity increases
  const eta = hydrostaticState === 'hydrostatic' ? 0.72 : hydrostaticState === 'quasi' ? 0.48 : 0.3;

  const voigt = (x: number, center: number, g: number, s: number) => {
    const dx = x - center;
    const lor = (g * g) / (dx * dx + g * g);
    const gau = Math.exp(-0.5 * (dx * dx) / (s * s));
    return eta * lor + (1 - eta) * gau;
  };

  const i1 = 1.0 * voigt(lambdaNm, r1Nm, gamma, sigma);
  // R2 is typically ~0.58 of R1 intensity and slightly narrower
  const i2 = 0.58 * voigt(lambdaNm, r2Nm, gamma * 0.92, sigma * 0.92);
  return Math.min(1.12, i1 + i2);
}

/**
 * Physically grounded Planck blackbody thermal incandescence RGB (0..1)
 * for laser-heated DAC sample temperatures (300 K .. 4000 K).
 */
export function blackbodyRGB(tempK: number): [number, number, number] {
  if (tempK < 650) {
    return [0.0, 0.0, 0.0];
  }
  const t = Math.min(4500, Math.max(650, tempK));

  // Intensity ramp from barely visible dark red (~750 K) to blinding incandescent (>3200 K)
  // Color temperature curve (Tanner Helland / Planckian locus calibrated for 800-4000 K)
  let r: number;
  let g: number;
  let b: number;

  if (t < 1100) {
    const u = (t - 650) / 450;
    r = 0.45 + 0.55 * u;
    g = 0.04 * u * u;
    b = 0.0;
  } else if (t < 1900) {
    const u = (t - 1100) / 800;
    r = 1.0;
    g = 0.04 + 0.44 * Math.pow(u, 1.25);
    b = 0.02 * u * u;
  } else if (t < 2900) {
    const u = (t - 1900) / 1000;
    r = 1.0;
    g = 0.48 + 0.36 * u;
    b = 0.02 + 0.38 * Math.pow(u, 1.4);
  } else {
    const u = Math.min(1, (t - 2900) / 1100);
    r = 1.0;
    g = 0.84 + 0.14 * u;
    b = 0.4 + 0.56 * u;
  }

  return [
    Math.min(1, Math.max(0, r)),
    Math.min(1, Math.max(0, g)),
    Math.min(1, Math.max(0, b)),
  ];
}

export function blackbodyHex(tempK: number): string {
  const [r, g, b] = blackbodyRGB(tempK);
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** Normalized visible thermal glow intensity (0 at <=700 K -> 1 at 4000 K) */
export function blackbodyGlowStrength(tempK: number, laserOn: boolean): number {
  if (!laserOn || tempK <= 680) return 0;
  const u = Math.min(1, (tempK - 680) / (4000 - 680));
  return Math.pow(u, 0.72);
}

export interface XrdRing {
  hkl: string;
  dSpacingAngstrom: number;
  twoThetaDeg: number;
  twoThetaRad: number;
  relativeIntensity: number;
  color: string;
}

export interface XrdState {
  energyKeV: number;
  wavelengthAngstrom: number;
  vOverV0: number;
  rings: XrdRing[];
}

/**
 * 3rd-order Birch-Murnaghan EOS solver (Newton-Raphson) for Au calibrant
 * K0 = 167 GPa, K0' = 5.5, a0 = 4.0782 Å (fcc Au).
 * Returns synchrotron XRD Debye-Scherrer diffraction cones for 30 keV X-rays.
 */
export function computeXrdState(pressureGPa: number, energyKeV = 30.0): XrdState {
  const wavelengthAngstrom = 12.39842 / energyKeV; // 0.4133 Å at 30 keV
  const K0 = 167.0;
  const Kp = 5.5;
  const a0 = 4.0782;

  // Solve P(eta) = 1.5 * K0 * (eta^(7/3) - eta^(5/3)) * [1 + 0.75*(Kp-4)*(eta^(2/3)-1)] = P
  // where eta = V0 / V >= 1
  const P = Math.max(0, pressureGPa);
  let eta = 1.0 + P / (K0 * 1.4);
  for (let i = 0; i < 14; i++) {
    const e23 = Math.pow(eta, 2 / 3);
    const e53 = Math.pow(eta, 5 / 3);
    const e73 = e53 * e23;
    const bracket = 1 + 0.75 * (Kp - 4) * (e23 - 1);
    const f = 1.5 * K0 * (e73 - e53) * bracket - P;
    const df =
      1.5 *
      K0 *
      (((7 / 3) * Math.pow(eta, 4 / 3) - (5 / 3) * e23) * bracket +
        (e73 - e53) * (0.5 * (Kp - 4) * Math.pow(eta, -1 / 3)));
    const step = f / Math.max(1e-6, df);
    eta = Math.max(1.0, eta - step);
    if (Math.abs(step) < 1e-6) break;
  }

  const vOverV0 = 1 / eta;
  const aP = a0 * Math.pow(vOverV0, 1 / 3);

  // Use strong low-index reflections visible clearly within the 70° (2θ <= 35°) Boehler-Almax cone
  const planes: { hkl: string; q2: number; relI: number; color: string }[] = [
    { hkl: '(111)', q2: 3, relI: 1.0, color: '#0284c7' },
    { hkl: '(200)', q2: 4, relI: 0.62, color: '#2563eb' },
    { hkl: '(220)', q2: 8, relI: 0.46, color: '#7c3aed' },
  ];

  const rings: XrdRing[] = planes.map((pl) => {
    const d = aP / Math.sqrt(pl.q2);
    const sinTheta = Math.min(0.54, wavelengthAngstrom / (2 * d));
    // Amplify visual angle slightly? Keep real Bragg 2theta for Au at 30 keV (10.1°, 11.7°, 16.6° -> up to ~20° at 200 GPa),
    // which naturally fits beautifully inside the 70° (±35°) Boehler-Almax conical opening!
    const twoThetaRad = 2 * Math.asin(sinTheta);
    return {
      hkl: pl.hkl,
      dSpacingAngstrom: d,
      twoThetaDeg: (twoThetaRad * 180) / Math.PI,
      twoThetaRad,
      relativeIntensity: pl.relI,
      color: pl.color,
    };
  });

  return {
    energyKeV,
    wavelengthAngstrom,
    vOverV0,
    rings,
  };
}

/** Estimate macroscopic axial clamping load (kN) across the 4 M4 screws */
export function computeClampForceKN(pressureGPa: number, culetType: CuletType): number {
  const p = Math.max(0, pressureGPa);
  // Effective bearing radius includes culet flat + gasket shoulder support (~1.6x outer culet radius)
  const effectiveRadiusMm =
    culetType === '300-flat' ? 0.24 : culetType === '150-300-bevel' ? 0.19 : 0.145;
  const areaMm2 = Math.PI * effectiveRadiusMm * effectiveRadiusMm;
  // Average stress across the gasket shoulder is ~0.42 * peak culet pressure; 1 GPa * 1 mm² = 1 kN
  return Math.min(32, p * areaMm2 * 0.46 + (p > 0.2 ? 0.45 : 0));
}

/** Culet pressure rating note */
export const CULET_SPECS: Record<
  CuletType,
  {
    labelEn: string;
    labelZh: string;
    flatDiameterUm: number;
    outerDiameterUm: number;
    bevelDeg: number;
    maxPressureGPa: number;
    initialGapUm: number;
    minGapUm: number;
  }
> = {
  '300-flat': {
    labelEn: '300 µm Flat',
    labelZh: '300 µm 平砧面',
    flatDiameterUm: 300,
    outerDiameterUm: 300,
    bevelDeg: 0,
    maxPressureGPa: 75,
    initialGapUm: 52,
    minGapUm: 22,
  },
  '150-300-bevel': {
    labelEn: '150/300 µm 8.5° Bevel',
    labelZh: '150/300 µm 8.5° 倒角',
    flatDiameterUm: 150,
    outerDiameterUm: 300,
    bevelDeg: 8.5,
    maxPressureGPa: 150,
    initialGapUm: 44,
    minGapUm: 16,
  },
  '50-300-megabar': {
    labelEn: '50/300 µm Megabar',
    labelZh: '50/300 µm 兆巴双倒角',
    flatDiameterUm: 50,
    outerDiameterUm: 300,
    bevelDeg: 8.5,
    maxPressureGPa: 250,
    initialGapUm: 34,
    minGapUm: 11,
  },
};
