import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractivePart } from '../InteractivePart';
import { useDacStore, layerExplosion } from '../../store/useDacStore';
import {
  COLORS,
  sampleColor,
  emissiveFromHeat,
  rubyMaterial,
} from '../../geometry/materials';
import { LAYOUT, culetGap } from '../../geometry/layout';

/** Sample + PTM + ruby inside the tiny gasket hole (≪ culet). */
export function SampleChamber() {
  const visible = useDacStore((s) => s.layerVisible['sample-chamber']);
  const explosion = useDacStore((s) => s.explosion);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const temperatureK = useDacStore((s) => s.temperatureK);
  const phaseState = useDacStore((s) => s.phaseState);
  const laserOn = useDacStore((s) => s.laserOn);
  const medium = useDacStore((s) => s.medium);
  const exp = layerExplosion(explosion, 4);

  const sampleRef = useRef<THREE.Mesh>(null);
  const mediumRef = useRef<THREE.MeshStandardMaterial>(null);
  const rubyMat = useMemo(() => rubyMaterial(0.75), []);

  const gap = culetGap(pressureGPa);
  const holeR = Math.max(
    LAYOUT.culetR * 0.28,
    LAYOUT.gasketHoleR * (1 - (pressureGPa / 120) * 0.25),
  );
  const sampleR = holeR * 0.45;

  useFrame(() => {
    if (sampleRef.current) {
      const mat = sampleRef.current.material as THREE.MeshStandardMaterial;
      mat.color.copy(sampleColor(phaseState, pressureGPa, temperatureK));
      mat.emissive.copy(mat.color);
      // Cap emissive so heating never blinds the view
      mat.emissiveIntensity = Math.min(
        0.55,
        emissiveFromHeat(temperatureK, laserOn) * 0.35,
      );
      sampleRef.current.scale.setScalar(1);
    }
    if (mediumRef.current) {
      mediumRef.current.opacity = 0.32;
    }
  });

  if (!visible) return null;

  const mediumColor =
    medium === 'He'
      ? '#a5f3fc'
      : medium === 'Ne'
        ? '#c4b5fd'
        : medium === 'NaCl'
          ? '#f5f5f4'
          : '#86efac';

  const side = exp * 0.22;

  return (
    <InteractivePart partId="sample-chamber">
      <group position={[side, 0, 0]}>
        {/* PTM fills the small chamber */}
        <mesh>
          <cylinderGeometry args={[holeR * 0.95, holeR * 0.95, gap * 0.88, 20]} />
          <meshStandardMaterial
            ref={mediumRef}
            color={mediumColor}
            transparent
            opacity={0.35}
            metalness={0.05}
            roughness={0.12}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={sampleRef} castShadow>
          <sphereGeometry args={[sampleR, 20, 14]} />
          <meshStandardMaterial
            color={COLORS.sample}
            metalness={0.2}
            roughness={0.5}
            emissive={COLORS.sample}
            emissiveIntensity={0.1}
          />
        </mesh>
        {/* Ruby chip — R1 pressure gauge */}
        <mesh
          position={[holeR * 0.45, gap * 0.08, holeR * 0.2]}
          material={rubyMat}
        >
          <octahedronGeometry args={[sampleR * 0.35, 0]} />
        </mesh>
      </group>
    </InteractivePart>
  );
}
