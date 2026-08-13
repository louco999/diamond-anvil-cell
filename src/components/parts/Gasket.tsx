import { useMemo } from 'react';
import * as THREE from 'three';
import { InteractivePart } from '../InteractivePart';
import { useDacStore, layerExplosion } from '../../store/useDacStore';
import { gasketMaterial } from '../../geometry/materials';
import { LAYOUT, culetGap } from '../../geometry/layout';

/**
 * Thin metal gasket BETWEEN culets only.
 * Outer Ø ≈ 1.6× culet (Almax: chamber ~⅓–½ culet; foil just around tips).
 * NOT a large disc bigger than the diamond tables.
 */
export function Gasket() {
  const visible = useDacStore((s) => s.layerVisible.gasket);
  const explosion = useDacStore((s) => s.explosion);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const exp = layerExplosion(explosion, 3);

  const gap = culetGap(pressureGPa);
  // Gasket fills most of the culet gap (pre-indented thickness)
  const thickness = Math.max(0.006, gap * 0.9 - (pressureGPa / 120) * 0.002);
  const outerR = LAYOUT.gasketOuterR;
  const indentR = LAYOUT.gasketIndentR;
  // Hole shrinks slightly under load
  const holeR = Math.max(
    LAYOUT.culetR * 0.28,
    LAYOUT.gasketHoleR * (1 - (pressureGPa / 120) * 0.25),
  );

  const mat = useMemo(() => gasketMaterial(), []);

  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: thickness * 0.08,
      bevelSize: thickness * 0.06,
      bevelSegments: 2,
      curveSegments: 48,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -thickness / 2, 0);
    return g;
  }, [holeR, thickness, outerR]);

  if (!visible) return null;

  // Side pull on explode so tips stay readable
  const side = exp * 0.25;

  return (
    <InteractivePart partId="gasket">
      <group position={[side, 0, 0]}>
        <mesh geometry={geo} material={mat} castShadow receiveShadow />
        {/* Pre-indent land (darker) — diameter ≈ culet */}
        <mesh>
          <cylinderGeometry args={[indentR, indentR, thickness * 0.45, 40]} />
          <meshStandardMaterial color="#4a3c30" metalness={0.55} roughness={0.48} />
        </mesh>
        {/* Culet contact imprint on both faces */}
        {[1, -1].map((s) => (
          <mesh
            key={s}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, s * (thickness / 2 + 0.0004), 0]}
          >
            <ringGeometry args={[LAYOUT.culetR * 0.88, LAYOUT.culetR * 1.02, 40]} />
            <meshStandardMaterial color="#2a2218" metalness={0.3} roughness={0.7} />
          </mesh>
        ))}
      </group>
    </InteractivePart>
  );
}
