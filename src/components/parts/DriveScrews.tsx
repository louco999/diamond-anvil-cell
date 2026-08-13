import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractivePart } from '../InteractivePart';
import { useDacStore, layerExplosion } from '../../store/useDacStore';
import { LAYOUT, tableWorldY, screwAdvance } from '../../geometry/layout';
import { createAnnulusGeometry } from '../../geometry/annulus';

/**
 * Four drive screws + force plates.
 * Plates have REAL central optical ports — diamond tables and laser path
 * pass through both ends (no solid metal blocking the axis).
 */
export function DriveScrews() {
  const visible = useDacStore((s) => s.layerVisible['drive-screws']);
  const explosion = useDacStore((s) => s.explosion);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const simRunning = useDacStore((s) => s.simRunning);
  const simProgress = useDacStore((s) => s.simProgress);
  const exp = layerExplosion(explosion, 0);

  const screwGroups = useRef<(THREE.Group | null)[]>([]);
  const spinExtra = useRef(0);

  const tables = tableWorldY(pressureGPa);
  const adv = screwAdvance(pressureGPa);

  const plateMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#9aa4b0',
        metalness: 0.95,
        roughness: 0.28,
        clearcoat: 0.35,
        clearcoatRoughness: 0.3,
        envMapIntensity: 1.45,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const portMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#2e343c',
        metalness: 0.85,
        roughness: 0.38,
        envMapIntensity: 1.15,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const screwMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#6e7680',
        metalness: 0.96,
        roughness: 0.22,
        clearcoat: 0.25,
        envMapIntensity: 1.5,
      }),
    [],
  );
  const headMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#d4dae2',
        metalness: 0.98,
        roughness: 0.14,
        clearcoat: 0.55,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.65,
      }),
    [],
  );

  const {
    plateR,
    plateH,
    plateBore,
    screwCount,
    screwCircleR,
    screwR,
    screwHeadR,
    seatH,
  } = LAYOUT;

  // Real hole — not a solid disc
  const plateGeo = useMemo(
    () => createAnnulusGeometry(plateR, plateBore, plateH, 72),
    [plateR, plateBore, plateH],
  );

  useFrame((_, dt) => {
    if (simRunning) {
      spinExtra.current += dt * (1.8 + simProgress * 3.5);
    }
    const loadAngle = (pressureGPa / 120) * Math.PI * 4;
    const angle = loadAngle + spinExtra.current;
    for (const g of screwGroups.current) {
      if (g) g.rotation.y = angle;
    }
  });

  if (!visible) return null;

  const upperPlateY = tables.upper + seatH + plateH / 2 + exp * 0.35;
  const lowerPlateY = tables.lower - seatH - plateH / 2 - exp * 0.35;
  const span = Math.max(0.15, upperPlateY - lowerPlateY - adv);
  const midY = (upperPlateY + lowerPlateY) / 2;

  const ForcePlate = ({ y, flip }: { y: number; flip: boolean }) => (
    <group position={[0, y, 0]}>
      {/* Annular plate with optical port */}
      <mesh geometry={plateGeo} material={plateMat} castShadow receiveShadow />

      {/* Bore wall (depth cue for the hole) */}
      <mesh material={portMat}>
        <cylinderGeometry args={[plateBore, plateBore, plateH * 0.98, 48, 1, true]} />
      </mesh>

      {/* Chamfer rim — outer face of port (laser enters / exits here) */}
      <mesh
        position={[0, flip ? -plateH / 2 - 0.001 : plateH / 2 + 0.001, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={headMat}
      >
        <ringGeometry args={[plateBore, plateBore + 0.022, 48]} />
      </mesh>
      {/* Inner face rim toward diamond */}
      <mesh
        position={[0, flip ? plateH / 2 + 0.001 : -plateH / 2 - 0.001, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={portMat}
      >
        <ringGeometry args={[plateBore, plateBore + 0.014, 48]} />
      </mesh>

      {/* Optional conical light funnel (visual open aperture) */}
      <mesh
        position={[0, flip ? plateH * 0.15 : -plateH * 0.15, 0]}
        rotation={flip ? [0, 0, 0] : [Math.PI, 0, 0]}
        material={portMat}
      >
        <cylinderGeometry
          args={[plateBore * 0.92, plateBore * 1.15, plateH * 0.5, 40, 1, true]}
        />
      </mesh>
    </group>
  );

  return (
    <InteractivePart partId="drive-screws">
      {/* Upper plate — hole so laser + diamond table leak out upward */}
      <ForcePlate y={upperPlateY} flip={false} />
      {/* Lower plate — hole so laser + diamond table leak out downward */}
      <ForcePlate y={lowerPlateY} flip />

      {Array.from({ length: screwCount }).map((_, i) => {
        const a = (i / screwCount) * Math.PI * 2 + Math.PI / 4;
        const x = Math.cos(a) * screwCircleR;
        const z = Math.sin(a) * screwCircleR;
        const headY = upperPlateY + plateH / 2 + 0.02 - adv * 0.5;
        const nutY = lowerPlateY - plateH / 2 - 0.014 + adv * 0.3;

        return (
          <group key={i} position={[x, 0, z]}>
            <group
              ref={(el) => {
                screwGroups.current[i] = el;
              }}
            >
              <mesh position={[0, midY, 0]} castShadow material={screwMat}>
                <cylinderGeometry args={[screwR, screwR, span, 16]} />
              </mesh>
              {Array.from({ length: 8 }).map((_, k) => (
                <mesh
                  key={k}
                  position={[0, midY - span * 0.35 + k * (span * 0.08), 0]}
                  material={screwMat}
                >
                  <torusGeometry args={[screwR * 1.1, 0.0028, 6, 16]} />
                </mesh>
              ))}
              <mesh position={[0, headY, 0]} material={headMat} castShadow>
                <cylinderGeometry args={[screwHeadR, screwHeadR, 0.03, 6]} />
              </mesh>
              <mesh position={[0, headY + 0.016, 0]} material={screwMat}>
                <boxGeometry args={[screwHeadR * 1.1, 0.004, screwHeadR * 0.22]} />
              </mesh>
              <mesh
                position={[0, headY + 0.016, 0]}
                rotation={[0, Math.PI / 2, 0]}
                material={screwMat}
              >
                <boxGeometry args={[screwHeadR * 1.1, 0.004, screwHeadR * 0.22]} />
              </mesh>
              <mesh position={[0, nutY, 0]} material={headMat}>
                <cylinderGeometry args={[screwHeadR * 0.9, screwHeadR * 0.9, 0.022, 6]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </InteractivePart>
  );
}
