import * as THREE from 'three';
import { LAYOUT } from './layout';

/**
 * Classic diamond *anvil* solid:
 * 16-facet truncated cone, large flat TABLE → small flat CULET.
 *
 * Local coords:  culet plane y=0, table plane y=+H, axis +Y.
 */
export function createDiamondAnvilGeometry(opts?: {
  tableR?: number;
  girdleR?: number;
  culetR?: number;
  height?: number;
  facets?: number;
}): THREE.BufferGeometry {
  const tableR = opts?.tableR ?? LAYOUT.tableR;
  const girdleR = opts?.girdleR ?? LAYOUT.girdleR;
  const culetR = opts?.culetR ?? LAYOUT.culetR;
  const H = opts?.height ?? LAYOUT.diamondH;
  const facets = opts?.facets ?? LAYOUT.facets;

  // Sharp anvil profile (Wikipedia / lab schematic silhouette)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(culetR, 0), // flat culet
    new THREE.Vector2(culetR * 1.08, H * 0.03),
    new THREE.Vector2(girdleR * 0.35, H * 0.32),
    new THREE.Vector2(girdleR * 0.68, H * 0.58),
    new THREE.Vector2(girdleR, H * 0.78),
    new THREE.Vector2(tableR, H * 0.92),
    new THREE.Vector2(tableR, H), // flat table
    new THREE.Vector2(0, H),
  ];

  const geo = new THREE.LatheGeometry(pts, facets);
  geo.computeVertexNormals();
  // Flat-shade-ish facets: recompute without smoothing across sharp edges
  // (Lathe already creates distinct radial segments at low facet count)
  return geo;
}

/**
 * Explicit 16-gon frustum mesh (hard facet edges, very readable).
 * Preferred for teaching silhouette.
 */
export function createFacetedAnvilGeometry(opts?: {
  tableR?: number;
  culetR?: number;
  height?: number;
  facets?: number;
}): THREE.BufferGeometry {
  const tableR = opts?.tableR ?? LAYOUT.tableR;
  const culetR = opts?.culetR ?? LAYOUT.culetR;
  const H = opts?.height ?? LAYOUT.diamondH;
  const N = opts?.facets ?? LAYOUT.facets;

  // Multi-level frustum rings for pavilion curve
  const levels: { y: number; r: number }[] = [
    { y: 0, r: culetR },
    { y: H * 0.04, r: culetR * 1.1 },
    { y: H * 0.35, r: tableR * 0.42 },
    { y: H * 0.62, r: tableR * 0.72 },
    { y: H * 0.82, r: tableR * 0.95 },
    { y: H, r: tableR },
  ];

  const positions: number[] = [];
  const indices: number[] = [];
  const normals: number[] = [];

  const ring = (y: number, r: number) => {
    const out: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI / N; // flat-to-front
      out.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    return out;
  };

  const rings = levels.map((L) => ring(L.y, L.r));
  const vIndex: number[][] = [];

  // Push vertices
  let vi = 0;
  for (let r = 0; r < rings.length; r++) {
    vIndex[r] = [];
    for (let i = 0; i < N; i++) {
      const p = rings[r][i];
      positions.push(p.x, p.y, p.z);
      normals.push(0, 0, 0); // filled later
      vIndex[r][i] = vi++;
    }
  }
  // Centers for caps
  const culetCenter = vi++;
  positions.push(0, 0, 0);
  normals.push(0, -1, 0);
  const tableCenter = vi++;
  positions.push(0, H, 0);
  normals.push(0, 1, 0);

  const addTri = (a: number, b: number, c: number) => {
    indices.push(a, b, c);
  };

  // Side quads between rings
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const a = vIndex[r][i];
      const b = vIndex[r][j];
      const c = vIndex[r + 1][j];
      const d = vIndex[r + 1][i];
      addTri(a, b, c);
      addTri(a, c, d);
    }
  }

  // Culet cap (facing −Y local)
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    addTri(culetCenter, vIndex[0][j], vIndex[0][i]);
  }
  // Table cap (facing +Y local)
  const last = rings.length - 1;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    addTri(tableCenter, vIndex[last][i], vIndex[last][j]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Slightly hard edges
  geo.computeBoundingSphere();
  return geo;
}

export { culetGap, DIAMOND_H } from './layout';
