/**
 * Ruby R1 fluorescence pressure scale — teaching approximation of Mao et al.
 *
 * Quasi-hydrostatic form (Mao 1986 style):
 *   P = (A/B) * [ (λ/λ0)^B − 1 ]
 * Invert for λ(P):
 *   λ = λ0 * (1 + P·B/A)^(1/B)
 *
 * Not a calibration certificate — illustrative only.
 */

export const RUBY_A_GPA = 1904;
export const RUBY_B = 7.665;
/** Ambient R1 peak wavelength (nm), room temperature approx. */
export const LAMBDA0_R1_NM = 694.24;
/** Ambient R2 peak offset (nm) below R1. */
export const R2_OFFSET_NM = 1.4;

export function lambdaR1Nm(pressureGPa: number): number {
  const p = Math.max(0, pressureGPa);
  return LAMBDA0_R1_NM * Math.pow(1 + (p * RUBY_B) / RUBY_A_GPA, 1 / RUBY_B);
}

export function lambdaR2Nm(pressureGPa: number): number {
  return lambdaR1Nm(pressureGPa) - R2_OFFSET_NM;
}

/** Invert Mao scale: pressure from measured R1 wavelength (nm). */
export function pressureFromLambdaR1(lambdaNm: number): number {
  if (lambdaNm <= LAMBDA0_R1_NM) return 0;
  const ratio = lambdaNm / LAMBDA0_R1_NM;
  return (RUBY_A_GPA / RUBY_B) * (Math.pow(ratio, RUBY_B) - 1);
}

/**
 * Synthetic fluorescence spectrum: two Lorentzian peaks (R1, R2) + baseline.
 * Returns intensity samples vs wavelength (nm).
 */
export function rubySpectrum(
  pressureGPa: number,
  opts?: { lambdaMin?: number; lambdaMax?: number; n?: number; widthNm?: number },
): { lambda: number[]; intensity: number[]; r1: number; r2: number } {
  const lambdaMin = opts?.lambdaMin ?? 690;
  const lambdaMax = opts?.lambdaMax ?? 710;
  const n = opts?.n ?? 220;
  const w = opts?.widthNm ?? 0.28;

  const r1 = lambdaR1Nm(pressureGPa);
  const r2 = lambdaR2Nm(pressureGPa);

  const lambda: number[] = [];
  const intensity: number[] = [];

  for (let i = 0; i < n; i++) {
    const L = lambdaMin + ((lambdaMax - lambdaMin) * i) / (n - 1);
    const i1 = 1.0 / (1 + Math.pow((L - r1) / w, 2));
    const i2 = 0.55 / (1 + Math.pow((L - r2) / w, 2));
    const base = 0.04 + 0.01 * Math.sin((L - lambdaMin) * 0.8);
    lambda.push(L);
    intensity.push(base + i1 + i2);
  }

  return { lambda, intensity, r1, r2 };
}

/** Human-readable shift from ambient. */
export function deltaLambdaR1Nm(pressureGPa: number): number {
  return lambdaR1Nm(pressureGPa) - LAMBDA0_R1_NM;
}
