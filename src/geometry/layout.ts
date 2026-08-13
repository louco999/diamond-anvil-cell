/**
 * Diamond Anvil Press — core assembly with screw loading.
 *
 * Proportions (Almax easyLab teaching scale of real ratios):
 *   - Sample chamber Ø ≈ ⅓–½ of culet Ø
 *   - Gasket is a thin foil around the culets only (NOT larger than diamond table)
 *   - Pre-indent footprint ≈ culet diameter
 *   - Force via 4 drive screws clamping seat plates
 *
 * Local diamond: culet y=0, table y=+diamondH
 */

export const LAYOUT = {
  // —— Diamond anvil (16-facet truncated cone) ——
  tableR: 0.22,
  girdleR: 0.225,
  /** Flat tip — pressure work face */
  culetR: 0.055,
  diamondH: 0.3,
  /** Thin chamber between culets (gasket thickness scale) */
  culetGap0: 0.022,
  facets: 16,

  // —— Gasket (tiny foil between tips only) ——
  // Real: foil pre-indented by culets; hole ~0.3–0.5× culet.
  // Outer diameter only slightly larger than culet — NOT table-sized.
  /** Outer radius ≈ 1.6× culet (small disc at contact) */
  gasketOuterR: 0.055 * 1.65,
  /** Chamber hole ≈ 0.42× culet */
  gasketHoleR: 0.055 * 0.42,
  /** Pre-indent ring ≈ culet */
  gasketIndentR: 0.055 * 1.05,

  // —— WC seats (annular: central optical cone through to diamond table) ——
  seatOuterR: 0.235,
  seatH: 0.055,
  /** Wide aperture so laser / diamond table are visible through seat */
  seatConeOuter: 0.13,
  seatConeInner: 0.09,
  seatBore: 0.085,

  // —— Force plates + drive screws ——
  // Real DAC: plates have large central ports for optical / laser access.
  plateR: 0.38,
  plateH: 0.05,
  /** Optical port — diamond table must show through both ends */
  plateBore: 0.155,
  plateChamfer: 0.02,
  screwCount: 4,
  screwCircleR: 0.32,
  screwR: 0.018,
  screwHeadR: 0.032,
  screwLenExtra: 0.08,
} as const;

export function culetGap(pressureGPa: number): number {
  const close = Math.min(0.012, (pressureGPa / 120) * 0.012);
  return Math.max(0.007, LAYOUT.culetGap0 - close);
}

export function culetWorldY(pressureGPa: number): {
  lower: number;
  upper: number;
  half: number;
} {
  const half = culetGap(pressureGPa) / 2;
  return { lower: -half, upper: half, half };
}

export function tableWorldY(pressureGPa: number): { lower: number; upper: number } {
  const { lower, upper } = culetWorldY(pressureGPa);
  return {
    lower: lower - LAYOUT.diamondH,
    upper: upper + LAYOUT.diamondH,
  };
}

/** How far screws have advanced under load (illustrative). */
export function screwAdvance(pressureGPa: number): number {
  return Math.min(0.028, (pressureGPa / 120) * 0.028);
}

export const DIAMOND_H = LAYOUT.diamondH;
