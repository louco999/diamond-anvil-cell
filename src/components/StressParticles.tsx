import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDacStore } from '../store/useDacStore';
import { COLORS } from '../geometry/materials';
import { LAYOUT } from '../geometry/layout';

/** Axial stress flow into the culet midplane. */
export function StressParticles() {
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const budget = useDacStore((s) => s.particleBudget);
  const count = Math.floor(140 * budget);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: 160 }, () => ({
        r: 0.02 + Math.random() * LAYOUT.tableR * 0.35,
        a: Math.random() * Math.PI * 2,
        phase: Math.random(),
        side: Math.random() > 0.5 ? 1 : -1,
      })),
    [],
  );

  useFrame(({ clock }) => {
    if (!mesh.current || count < 1) return;
    const t = clock.elapsedTime;
    const speed = 0.4 + (pressureGPa / 120) * 1.3;
    const scale = 0.005 + Math.min(0.01, (pressureGPa / 120) * 0.012);
    const show = pressureGPa > 0.5;
    const reach = LAYOUT.diamondH * 0.85;

    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const u = (s.phase + t * speed * 0.15) % 1;
      const y = s.side * (reach * (1 - u));
      const spread = 0.25 + u * 0.75;
      dummy.position.set(
        Math.cos(s.a) * s.r * spread,
        y,
        Math.sin(s.a) * s.r * spread,
      );
      dummy.scale.setScalar(show ? scale * (0.5 + u) : 0);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    const mat = mesh.current.material as THREE.MeshBasicMaterial;
    mat.opacity = show ? 0.4 + Math.min(0.4, pressureGPa / 200) : 0;
  });

  if (count < 1) return null;

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial
        color={COLORS.stress}
        transparent
        opacity={0.4}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
