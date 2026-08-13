import { useMemo } from 'react';
import * as THREE from 'three';
import { InteractivePart } from '../InteractivePart';
import { useDacStore, layerExplosion } from '../../store/useDacStore';
import { seatMaterial, COLORS } from '../../geometry/materials';
import { LAYOUT, tableWorldY } from '../../geometry/layout';
import { createConicalSeatGeometry } from '../../geometry/annulus';

/**
 * WC backing seats with real conical optical ports.
 * Diamond table faces the large opening; laser passes through bore.
 */
export function Seats() {
  const visible = useDacStore((s) => s.layerVisible.seats);
  const explosion = useDacStore((s) => s.explosion);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const exp = layerExplosion(explosion, 2);

  const tables = tableWorldY(pressureGPa);
  const mat = useMemo(() => seatMaterial(), []);
  const face = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: COLORS.seatFace,
        metalness: 0.5,
        roughness: 0.35,
        side: THREE.DoubleSide,
      }),
    [],
  );

  const { seatOuterR: R, seatH: H, seatConeOuter, seatBore } = LAYOUT;

  // Upper seat: wide opening faces +Y (out), narrow toward diamond table (−Y)
  // Lower seat: wide opening faces −Y (out), narrow toward diamond table (+Y)
  const upperGeo = useMemo(
    () =>
      createConicalSeatGeometry({
        outerR: R,
        height: H,
        boreTop: seatConeOuter, // outer face (away from sample)
        boreBottom: seatBore, // toward diamond table
        segments: 48,
      }),
    [R, H, seatConeOuter, seatBore],
  );

  const lowerGeo = useMemo(
    () =>
      createConicalSeatGeometry({
        outerR: R,
        height: H,
        boreTop: seatBore, // toward diamond table
        boreBottom: seatConeOuter, // outer face (away from sample)
        segments: 48,
      }),
    [R, H, seatConeOuter, seatBore],
  );

  if (!visible) return null;

  const explode = exp * 0.32;

  return (
    <InteractivePart partId="seats">
      {/* Upper seat — hole aligned with plate port & diamond table */}
      <group position={[0, tables.upper + H / 2 + explode, 0]}>
        <mesh geometry={upperGeo} material={mat} castShadow />
        {/* Highlight open aperture */}
        <mesh position={[0, H / 2 + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={face}>
          <ringGeometry args={[seatConeOuter * 0.92, seatConeOuter + 0.012, 40]} />
        </mesh>
      </group>

      {/* Lower seat */}
      <group position={[0, tables.lower - H / 2 - explode, 0]}>
        <mesh geometry={lowerGeo} material={mat} castShadow />
        <mesh position={[0, -H / 2 - 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={face}>
          <ringGeometry args={[seatConeOuter * 0.92, seatConeOuter + 0.012, 40]} />
        </mesh>
      </group>
    </InteractivePart>
  );
}
