import * as THREE from 'three';
import type { CuletType, SeatType } from '../types/dac';
import { culetRadii, DIM } from './dimensions';

export interface DiamondGeoBundle {
  solid: THREE.BufferGeometry;
  edges: THREE.EdgesGeometry;
  pavilionAccentEdges: THREE.BufferGeometry;
}

/**
 * Generates a true gem-quality 16-facet Type IIa Diamond Anvil geometry
 * with sharp flat-faceted per-face normals (non-indexed triangles).
 *
 * Local coordinate convention:
 *   y = 0        : flat culet contact face (facing -Y)
 *   y = +H       : flat table face (facing +Y)
 *   axis = +Y
 *
 * Supports:
 *   - Boehler-Almax conical backing (60° conical crown cradling into conical WC seat)
 *   - Standard Flat Drukker cut (wide flat table on flat WC seat)
 *   - 3 culet geometries: 300 µm flat, 150/300 µm 8.5° bevel, 50/300 µm megabar bevel
 */
export function createGemDiamondBundle(
  culetType: CuletType,
  seatType: SeatType,
): DiamondGeoBundle {
  const N = DIM.diamondFacets; // 16 facets
  const H = DIM.diamondH;
  const girdleR = DIM.diamondGirdleR;
  const tableR =
    seatType === 'boehler-almax' ? DIM.diamondTableR_BA : DIM.diamondTableR_Flat;
  const { flatR, outerR, bevelH } = culetRadii(culetType);

  interface RingSpec {
    y: number;
    r: number;
    phaseOffset: number;
  }

  const rings: RingSpec[] = [];

  // Ring 0: inner flat culet
  rings.push({ y: 0, r: flatR, phaseOffset: 0 });

  // Optional Ring 1: 8.5° culet bevel outer edge
  if (bevelH > 1e-6 && outerR > flatR + 1e-6) {
    rings.push({ y: bevelH, r: outerR, phaseOffset: 0 });
  }

  // Pavilion tiers (lower pavilion main -> upper pavilion break -> girdle bottom -> girdle top)
  const pavilionStartY = bevelH;
  const girdleBottomY = seatType === 'boehler-almax' ? H * 0.67 : H * 0.80;
  const girdleTopY = seatType === 'boehler-almax' ? H * 0.72 : H * 0.86;

  // Lower pavilion main facets (slight half-step star facet rotation at break gives genuine gem sparkle!)
  rings.push({
    y: pavilionStartY + (girdleBottomY - pavilionStartY) * 0.44,
    r: outerR + (girdleR - outerR) * 0.46,
    phaseOffset: 0,
  });
  // Upper pavilion / girdle lower break
  rings.push({
    y: girdleBottomY,
    r: girdleR,
    phaseOffset: 0,
  });
  // Girdle upper rim
  rings.push({
    y: girdleTopY,
    r: girdleR,
    phaseOffset: 0,
  });

  // Crown (Boehler-Almax conical backing vs Drukker bezel crown)
  if (seatType === 'boehler-almax') {
    // 16-facet conical crown backing seating into the 60° WC collar
    rings.push({
      y: H,
      r: tableR,
      phaseOffset: 0,
    });
  } else {
    // Standard Drukker bezel + star crown into wide flat table
    rings.push({
      y: girdleTopY + (H - girdleTopY) * 0.55,
      r: girdleR - (girdleR - tableR) * 0.52,
      phaseOffset: Math.PI / N,
    });
    rings.push({
      y: H,
      r: tableR,
      phaseOffset: 0,
    });
  }

  const ringPoints = rings.map((spec) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + spec.phaseOffset;
      pts.push(new THREE.Vector3(Math.cos(a) * spec.r, spec.y, Math.sin(a) * spec.r));
    }
    return pts;
  });

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const faceN = new THREE.Vector3();

  // Push non-indexed flat-shaded triangle with guaranteed outward normal
  const pushFlatTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    vA.copy(a);
    vB.copy(b);
    vC.copy(c);
    ab.subVectors(vB, vA);
    ac.subVectors(vC, vA);
    faceN.crossVectors(ab, ac).normalize();

    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    normals.push(
      faceN.x,
      faceN.y,
      faceN.z,
      faceN.x,
      faceN.y,
      faceN.z,
      faceN.x,
      faceN.y,
      faceN.z,
    );
    uvs.push(
      a.x / (girdleR * 2) + 0.5,
      a.y / H,
      b.x / (girdleR * 2) + 0.5,
      b.y / H,
      c.x / (girdleR * 2) + 0.5,
      c.y / H,
    );
  };

  // Side facet strips between consecutive rings
  for (let r = 0; r < ringPoints.length - 1; r++) {
    const lo = ringPoints[r];
    const hi = ringPoints[r + 1];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      // Outward CCW check:
      // lo[i] -> hi[i] goes +Y, lo[i] -> lo[j] goes +theta (CCW around +Y -> from +X toward +Z? Wait: x=cos, z=sin means +theta goes from +X to +Z, which is CW when viewed from +Y!)
      // Let's check cross(hi[i]-lo[i], lo[j]-lo[i]):
      //   (0, +1, 0) x (0, 0, +1) = (+1, 0, 0) = OUTWARD!
      // So (lo[i], hi[i], hi[j]) and (lo[i], hi[j], lo[j]) have OUTWARD normals!
      pushFlatTri(lo[i], hi[i], hi[j]);
      pushFlatTri(lo[i], hi[j], lo[j]);
    }
  }

  // Flat culet cap (y = 0, outward normal = (0, -1, 0))
  const culetCenter = new THREE.Vector3(0, 0, 0);
  const lo0 = ringPoints[0];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    // cross(lo0[i], lo0[j]) at i=0 (+X) and j=1 (+X,+Z): (+1,0,0) x (0,0,+1) = (0, -1, 0) -> OUTWARD (-Y)!
    pushFlatTri(culetCenter, lo0[i], lo0[j]);
  }

  // Flat table cap (y = H, outward normal = (0, +1, 0))
  const tableCenter = new THREE.Vector3(0, H, 0);
  const topRing = ringPoints[ringPoints.length - 1];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    // Outward (+Y) -> reverse order (tableCenter, topRing[j], topRing[i])
    pushFlatTri(tableCenter, topRing[j], topRing[i]);
  }

  const solid = new THREE.BufferGeometry();
  solid.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  solid.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  solid.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  solid.computeBoundingSphere();
  solid.computeBoundingBox();

  const edges = new THREE.EdgesGeometry(solid, 8);

  // Subtle prismatic dispersion accent lines along every second pavilion ridge
  const accentPositions: number[] = [];
  const pavMidIdx = bevelH > 1e-6 ? 2 : 1;
  const girdleLoIdx = pavMidIdx + 1;
  const baseIdx = bevelH > 1e-6 ? 1 : 0;

  for (let i = 0; i < N; i += 2) {
    const p0 = ringPoints[baseIdx][i];
    const p1 = ringPoints[pavMidIdx][i];
    const p2 = ringPoints[girdleLoIdx][i];
    accentPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
    accentPositions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
  }
  const pavilionAccentEdges = new THREE.BufferGeometry();
  pavilionAccentEdges.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(accentPositions, 3),
  );

  return { solid, edges, pavilionAccentEdges };
}
