import * as THREE from 'three';
import type { CutawayMode } from '../types/dac';

export interface RevolvedSolidOptions {
  /** Number of azimuthal segments around full 2π */
  segments?: number;
  /** Cutaway mode: 'none' (360°), 'quarter' (270°, removes front-right +X/+Z), 'half' (180°, removes front +Z) */
  cutaway?: CutawayMode;
  /** Dihedral angle threshold in degrees above which profile corners get hard crease normals */
  creaseAngleDeg?: number;
  /** UV tiling scale for procedural brushed/sintered textures */
  uvScale?: number;
}

/**
 * Angle convention:
 *   x = r * cos(theta)
 *   z = r * sin(theta)
 *
 * Screen front (+Z) is theta = +π/2; right (+X) is theta = 0;
 * back (-Z) is theta = 3π/2; left (-X) is theta = π.
 *
 * - cutaway === 'none':    theta in [0, 2π]
 * - cutaway === 'quarter': removes front-right quadrant (+X, +Z), i.e. theta in (0, π/2).
 *                          Solid spans theta in [π/2, 2π] (270°).
 * - cutaway === 'half':    removes entire front half (+Z), i.e. theta in (0, π).
 *                          Solid spans theta in [π, 2π] (180°).
 */
export function cutawayAngles(cutaway: CutawayMode): {
  thetaStart: number;
  thetaLength: number;
  isCut: boolean;
} {
  if (cutaway === 'quarter') {
    return { thetaStart: Math.PI * 0.5, thetaLength: Math.PI * 1.5, isCut: true };
  }
  if (cutaway === 'half') {
    return { thetaStart: Math.PI, thetaLength: Math.PI, isCut: true };
  }
  return { thetaStart: 0, thetaLength: Math.PI * 2, isCut: false };
}

/** Test whether a component at azimuth angle `theta` (x=cos, z=sin) lies inside the removed cutaway wedge */
export function isAngleClippedByCutaway(theta: number, cutaway: CutawayMode): boolean {
  if (cutaway === 'none') return false;
  const norm = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (cutaway === 'quarter') {
    return norm > 0.02 && norm < Math.PI * 0.5 - 0.02;
  }
  // 'half' removes front +Z half (0, π)
  return norm > 0.02 && norm < Math.PI - 0.02;
}

/**
 * Builds a precision watertight revolved B-Rep-style solid from a closed 2D (r, y) polygon.
 *
 * - Group 0: Exterior revolved surfaces (smooth azimuthally, sharp hard creases at profile corners > creaseAngleDeg)
 * - Group 1: Watertight planar cross-section end-caps at thetaStart and thetaStart+thetaLength (only when cutaway !== 'none')
 *
 * Profile points `[r, y]` should describe a simple closed loop (automatically closed if last != first)
 * with all `r >= 0`. Winding is automatically normalized so outward normals always point away from solid interior!
 */
export function createRevolvedSolidGeometry(
  rawProfile: ReadonlyArray<readonly [number, number]>,
  options?: RevolvedSolidOptions,
): THREE.BufferGeometry {
  const fullSegments = options?.segments ?? 72;
  const cutaway = options?.cutaway ?? 'none';
  const creaseCos = Math.cos(((options?.creaseAngleDeg ?? 28) * Math.PI) / 180);
  const uvScale = options?.uvScale ?? 1.0;

  // Deduplicate adjacent identical vertices & ensure open list (loop implied)
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < rawProfile.length; i++) {
    const [r, y] = rawProfile[i];
    const prev = pts[pts.length - 1];
    if (!prev || Math.hypot(r - prev[0], y - prev[1]) > 1e-7) {
      pts.push([Math.max(0, r), y]);
    }
  }
  if (
    pts.length > 1 &&
    Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-7
  ) {
    pts.pop();
  }

  // Compute signed area in (r, y) plane; enforce CCW (signedArea > 0) so outward normal of edge (dr, dy) is (dy, -dr)
  let signedArea2 = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [r0, y0] = pts[i];
    const [r1, y1] = pts[(i + 1) % n];
    signedArea2 += r0 * y1 - r1 * y0;
  }
  if (signedArea2 < 0) {
    pts.reverse();
  }

  // Edge outward 2D normals (nr, ny) for each segment i -> (i+1)%n
  const edgeNormals: Array<[number, number]> = [];
  const edgeLengths: number[] = [];
  for (let i = 0; i < n; i++) {
    const [r0, y0] = pts[i];
    const [r1, y1] = pts[(i + 1) % n];
    const dr = r1 - r0;
    const dy = y1 - y0;
    const len = Math.hypot(dr, dy) || 1;
    edgeLengths.push(len);
    // For CCW polygon, right-hand normal (dy, -dr) points OUTWARD
    edgeNormals.push([dy / len, -dr / len]);
  }

  // Per-segment vertex normals (split hard creases when adjacent edges bend sharper than creaseAngleDeg)
  const segStartNormals: Array<[number, number]> = [];
  const segEndNormals: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const prevIdx = (i - 1 + n) % n;
    const nextIdx = (i + 1) % n;
    const curr = edgeNormals[i];
    const prev = edgeNormals[prevIdx];
    const next = edgeNormals[nextIdx];

    const dotPrev = curr[0] * prev[0] + curr[1] * prev[1];
    if (dotPrev >= creaseCos) {
      const mx = curr[0] + prev[0];
      const my = curr[1] + prev[1];
      const ml = Math.hypot(mx, my) || 1;
      segStartNormals.push([mx / ml, my / ml]);
    } else {
      segStartNormals.push(curr);
    }

    const dotNext = curr[0] * next[0] + curr[1] * next[1];
    if (dotNext >= creaseCos) {
      const mx = curr[0] + next[0];
      const my = curr[1] + next[1];
      const ml = Math.hypot(mx, my) || 1;
      segEndNormals.push([mx / ml, my / ml]);
    } else {
      segEndNormals.push(curr);
    }
  }

  const { thetaStart, thetaLength, isCut } = cutawayAngles(cutaway);
  const segs = Math.max(8, Math.round((fullSegments * thetaLength) / (Math.PI * 2)));

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  // Helper to push one triangle
  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    anx: number,
    any: number,
    anz: number,
    au: number,
    av: number,
    bx: number,
    by: number,
    bz: number,
    bnx: number,
    bny: number,
    bnz: number,
    bu: number,
    bv: number,
    cx: number,
    cy: number,
    cz: number,
    cnx: number,
    cny: number,
    cnz: number,
    cu: number,
    cv: number,
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    normals.push(anx, any, anz, bnx, bny, bnz, cnx, cny, cnz);
    uvs.push(au, av, bu, bv, cu, cv);
  };

  // Cumulative arc-length along profile for clean continuous V coordinate
  let vAccum = 0;

  // —— Group 0: Revolved exterior shell ——
  for (let i = 0; i < n; i++) {
    const [r0, y0] = pts[i];
    const [r1, y1] = pts[(i + 1) % n];
    const len = edgeLengths[i];
    const v0 = vAccum * uvScale;
    const v1 = (vAccum + len) * uvScale;
    vAccum += len;

    // Skip degenerate edges lying strictly on the Y-axis (r0=0 & r1=0)
    if (r0 < 1e-7 && r1 < 1e-7) continue;

    const [nr0, ny0] = segStartNormals[i];
    const [nr1, ny1] = segEndNormals[i];

    for (let s = 0; s < segs; s++) {
      const u0 = (s / segs) * (thetaLength / (Math.PI * 2)) * 4 * uvScale;
      const u1 = ((s + 1) / segs) * (thetaLength / (Math.PI * 2)) * 4 * uvScale;
      const th0 = thetaStart + (s / segs) * thetaLength;
      const th1 = thetaStart + ((s + 1) / segs) * thetaLength;

      const c0 = Math.cos(th0);
      const s0 = Math.sin(th0);
      const c1 = Math.cos(th1);
      const s1 = Math.sin(th1);

      // 4 corners on quad:
      // p00 = (r0, y0, th0), p10 = (r1, y1, th0)
      // p01 = (r0, y0, th1), p11 = (r1, y1, th1)
      // Check outward winding:
      // tangent_theta = (-sin, 0, cos), tangent_profile = (dr*cos, dy, dr*sin)
      // cross(p10 - p00, p01 - p00) = (dr*c, dy, dr*s) x (-r*s, 0, r*c) = (r*dy*c, -r*dr, r*dy*s) = r*(nr*c, ny, nr*s) -> OUTWARD!
      // So CCW outward triangles are: (p00, p10, p11) and (p00, p11, p01)!
      const p00x = r0 * c0,
        p00y = y0,
        p00z = r0 * s0;
      const p10x = r1 * c0,
        p10y = y1,
        p10z = r1 * s0;
      const p01x = r0 * c1,
        p01y = y0,
        p01z = r0 * s1;
      const p11x = r1 * c1,
        p11y = y1,
        p11z = r1 * s1;

      const n00x = nr0 * c0,
        n00y = ny0,
        n00z = nr0 * s0;
      const n10x = nr1 * c0,
        n10y = ny1,
        n10z = nr1 * s0;
      const n01x = nr0 * c1,
        n01y = ny0,
        n01z = nr0 * s1;
      const n11x = nr1 * c1,
        n11y = ny1,
        n11z = nr1 * s1;

      if (r1 > 1e-7) {
        pushTri(
          p00x,
          p00y,
          p00z,
          n00x,
          n00y,
          n00z,
          u0,
          v0,
          p10x,
          p10y,
          p10z,
          n10x,
          n10y,
          n10z,
          u0,
          v1,
          p11x,
          p11y,
          p11z,
          n11x,
          n11y,
          n11z,
          u1,
          v1,
        );
      }
      if (r0 > 1e-7) {
        pushTri(
          p00x,
          p00y,
          p00z,
          n00x,
          n00y,
          n00z,
          u0,
          v0,
          p11x,
          p11y,
          p11z,
          n11x,
          n11y,
          n11z,
          u1,
          v1,
          p01x,
          p01y,
          p01z,
          n01x,
          n01y,
          n01z,
          u1,
          v0,
        );
      }
    }
  }

  const shellVertexCount = positions.length / 3;

  // —— Group 1: Watertight planar cross-section caps on cut faces ——
  if (isCut) {
    const contour = pts.map(([r, y]) => new THREE.Vector2(r, y));
    const faces = THREE.ShapeUtils.triangulateShape(contour, []);

    const addCapFace = (theta: number, flipNormal: boolean) => {
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      // Basis on cap plane: e_r = (c, 0, s), e_y = (0, 1, 0)
      // cross(e_r, e_y) = (-s, 0, c) which points in +theta direction (into solid at thetaStart, OUTWARD at thetaEnd!)
      const sign = flipNormal ? -1 : 1;
      const nx = -s * sign;
      const ny = 0;
      const nz = c * sign;

      for (let f = 0; f < faces.length; f++) {
        const [ia, ib, ic] = faces[f];
        const a = pts[ia];
        const b = pts[flipNormal ? ic : ib];
        const d = pts[flipNormal ? ib : ic];

        pushTri(
          a[0] * c,
          a[1],
          a[0] * s,
          nx,
          ny,
          nz,
          a[0] * uvScale,
          a[1] * uvScale,
          b[0] * c,
          b[1],
          b[0] * s,
          nx,
          ny,
          nz,
          b[0] * uvScale,
          b[1] * uvScale,
          d[0] * c,
          d[1],
          d[0] * s,
          nx,
          ny,
          nz,
          d[0] * uvScale,
          d[1] * uvScale,
        );
      }
    };

    // At thetaStart: outward normal is -theta -> flipNormal = true
    addCapFace(thetaStart, true);
    // At thetaStart + thetaLength: outward normal is +theta -> flipNormal = false
    addCapFace(thetaStart + thetaLength, false);
  }

  const totalVertexCount = positions.length / 3;
  const capVertexCount = totalVertexCount - shellVertexCount;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

  geo.clearGroups();
  geo.addGroup(0, shellVertexCount, 0);
  if (capVertexCount > 0) {
    geo.addGroup(shellVertexCount, capVertexCount, 1);
  }

  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}
