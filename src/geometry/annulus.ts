import * as THREE from 'three';

/** Flat annular disc (ring plate) with a real through-hole. */
export function createAnnulusGeometry(
  outerR: number,
  innerR: number,
  height: number,
  segments = 64,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: segments,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -height / 2, 0);
  g.computeVertexNormals();
  return g;
}

/**
 * Seat with conical optical aperture (lathe profile).
 * Outer cylinder, inner cone wall, open bore — diamond table peeks through.
 */
export function createConicalSeatGeometry(opts: {
  outerR: number;
  height: number;
  boreTop: number;
  boreBottom: number;
  segments?: number;
}): THREE.BufferGeometry {
  const { outerR, height, boreTop, boreBottom, segments = 48 } = opts;
  // Profile: outer wall + top face + cone + bottom face
  // y from -h/2 to +h/2
  const h = height;
  const y0 = -h / 2;
  const y1 = h / 2;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(outerR, y0),
    new THREE.Vector2(outerR, y1),
    new THREE.Vector2(boreTop, y1),
    new THREE.Vector2(boreBottom, y0),
    new THREE.Vector2(outerR, y0),
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}
