import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import {
  computeExplosionOffsets,
  DIM,
  pistonDisplacementY,
  seatTableY,
} from '../../geometry/dimensions';
import {
  createRevolvedSolidGeometry,
  isAngleClippedByCutaway,
} from '../../geometry/revolvedSolid';
import { getProceduralPbrSet } from '../../geometry/textures';
import { InteractiveGroup, usePartHighlight } from './InteractiveGroup';

/**
 * Symmetric Mao-Bell / BX90 Piston-Cylinder Cell Body
 * (Vascomax C300 Maraging Stainless Steel)
 *
 * Includes:
 * - Outer barrel with 70° conical lower optical/XRD aperture, recessed lower WC seat pocket,
 *   precision inner piston bore, chamfered rims, and machined waist grip groove.
 * - Precision sliding upper piston with 70° conical upper optical/XRD aperture, recessed upper
 *   WC seat pocket, and chamfered top clamping flange.
 * - 2 hardened dowel alignment guide pins preventing torsional slip.
 */
export function CellBody() {
  const cutaway = useDacStore((s) => s.cutaway);
  const explosion = useDacStore((s) => s.explosion);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const culetType = useDacStore((s) => s.culetType);
  const theme = useDacStore((s) => s.theme);

  const barrelHighlight = usePartHighlight('cell-body');
  const pistonHighlight = usePartHighlight('piston');
  const pbr = useMemo(() => getProceduralPbrSet(), []);

  const exp = computeExplosionOffsets(explosion);
  const pistonShift = pistonDisplacementY(pressureGPa, culetType);
  const baseSeatTop = seatTableY(0, culetType) + DIM.seatH; // ~0.658 u

  // —— Barrel 2D Cross-Section Profile (CCW solid wall) ——
  const barrelGeo = useMemo(() => {
    const R = DIM.bodyOuterR; // 2.40
    const boreR = DIM.bodyBoreR; // 1.46
    const yBot = DIM.bodyBottomY; // -1.62
    const yTop = DIM.barrelTopY; // +0.88
    const ySeatBack = -baseSeatTop; // ~ -0.658
    const yCavBot = -DIM.chamberHalfH; // -0.26
    const seatPocketR = DIM.seatOuterR + DIM.seatPocketClearance; // 0.648
    const ch = 0.048;

    // 70° full optical cone (±35° from Y axis): tan(35°) = 0.7002
    const coneInnerR = Math.abs(ySeatBack) * 0.7002 + 0.015; // ~0.476
    const coneOuterR = Math.abs(yBot) * 0.7002 + 0.025; // ~1.16

    const profile: Array<[number, number]> = [
      // Bottom chamfered face starting from 70° cone rim
      [coneOuterR, yBot],
      [R - ch, yBot],
      [R, yBot + ch],
      // Outer cylinder wall with subtle machined relief groove near midplane
      [R, -0.34],
      [R - 0.035, -0.30],
      [R - 0.035, 0.24],
      [R, 0.28],
      // Upper barrel rim with bevel
      [R, yTop - ch],
      [R - ch, yTop],
      // Top annular lip into precision piston guide bore
      [boreR + 0.03, yTop],
      [boreR, yTop - 0.03],
      // Inner sliding bore down to central working cavity floor
      [boreR, yCavBot + 0.03],
      [boreR - 0.04, yCavBot],
      // Central cavity floor inward to recessed lower WC seat pocket
      [seatPocketR + 0.03, yCavBot],
      [seatPocketR, yCavBot - 0.03],
      [seatPocketR, ySeatBack],
      // Seat backing ledge inward to 70° optical/XRD aperture cone
      [coneInnerR, ySeatBack],
      // 70° conical optical window slope back to bottom face
      [coneOuterR, yBot],
    ];

    return createRevolvedSolidGeometry(profile, {
      segments: 84,
      cutaway,
      creaseAngleDeg: 24,
      uvScale: 0.7,
    });
  }, [baseSeatTop, cutaway]);

  // —— Piston 2D Cross-Section Profile ——
  const pistonGeo = useMemo(() => {
    const R = DIM.bodyOuterR; // 2.40 upper clamping flange
    const pR = DIM.pistonOuterR; // 1.44 sliding cylinder skirt
    const yFlangeBot = DIM.pistonFlangeBottomY; // +0.96
    const yTop = DIM.pistonTopY; // +1.62
    const ySeatBack = baseSeatTop; // ~ +0.658
    const yCavTop = DIM.chamberHalfH; // +0.26
    const seatPocketR = DIM.seatOuterR + DIM.seatPocketClearance; // 0.648
    const ch = 0.048;

    const coneInnerR = ySeatBack * 0.7002 + 0.015; // ~0.476
    const coneOuterR = yTop * 0.7002 + 0.025; // ~1.16

    const profile: Array<[number, number]> = [
      // Start at lower seat pocket inner rim
      [seatPocketR, yCavTop + 0.025],
      [seatPocketR + 0.025, yCavTop],
      // Piston lower face outward to sliding skirt
      [pR - 0.04, yCavTop],
      [pR, yCavTop + 0.04],
      // Precision sliding skirt wall upward to upper flange underside
      [pR, yFlangeBot - 0.025],
      [pR + 0.025, yFlangeBot],
      // Flange underside outward to outer diameter
      [R - ch, yFlangeBot],
      [R, yFlangeBot + ch],
      // Flange outer rim up to top face
      [R, yTop - ch],
      [R - ch, yTop],
      // Top face inward to 70° conical optical/XRD aperture rim
      [coneOuterR + 0.03, yTop],
      [coneOuterR, yTop - 0.025],
      // 70° conical aperture descending to upper WC seat backing ledge
      [coneInnerR, ySeatBack],
      [seatPocketR, ySeatBack],
      [seatPocketR, yCavTop + 0.025],
    ];

    return createRevolvedSolidGeometry(profile, {
      segments: 84,
      cutaway,
      creaseAngleDeg: 24,
      uvScale: 0.7,
    });
  }, [baseSeatTop, cutaway]);

  // —— Barrel Exterior + Cut-Section Materials ——
  const barrelMaterials = useMemo(() => {
    const isPaper = theme === 'paper';
    const outer = new THREE.MeshStandardMaterial({
      color: isPaper ? '#bfc9d4' : '#aeb9c7',
      metalness: 0.87,
      roughness: 0.34,
      roughnessMap: pbr.steelRoughness,
      bumpMap: pbr.steelBump,
      bumpScale: 0.0045,
      envMapIntensity: isPaper ? 1.18 : 1.32,
    });
    const section = new THREE.MeshStandardMaterial({
      color: isPaper ? '#d4dce6' : '#8ea0b5',
      metalness: 0.65,
      roughness: 0.44,
      bumpMap: pbr.sectionHatchBump,
      bumpScale: 0.007,
      envMapIntensity: isPaper ? 0.95 : 1.1,
    });
    return [outer, section];
  }, [pbr, theme]);

  // —— Piston Exterior + Cut-Section Materials (slightly brighter alloy contrast!) ——
  const pistonMaterials = useMemo(() => {
    const isPaper = theme === 'paper';
    const outer = new THREE.MeshStandardMaterial({
      color: isPaper ? '#d3dce6' : '#c6d1de',
      metalness: 0.9,
      roughness: 0.27,
      roughnessMap: pbr.steelRoughness,
      bumpMap: pbr.steelBump,
      bumpScale: 0.0035,
      envMapIntensity: isPaper ? 1.24 : 1.38,
    });
    const section = new THREE.MeshStandardMaterial({
      color: isPaper ? '#e4eaf1' : '#a8b8ca',
      metalness: 0.62,
      roughness: 0.4,
      bumpMap: pbr.sectionHatchBump,
      bumpScale: 0.006,
      envMapIntensity: isPaper ? 0.96 : 1.12,
    });
    return [outer, section];
  }, [pbr, theme]);

  // Apply dynamic hover/selected highlight cleanly without recreating materials
  barrelMaterials.forEach((m) => {
    m.emissive.set(barrelHighlight.emissiveColor);
    m.emissiveIntensity = barrelHighlight.emissiveIntensity;
  });
  pistonMaterials.forEach((m) => {
    m.emissive.set(pistonHighlight.emissiveColor);
    m.emissiveIntensity = pistonHighlight.emissiveIntensity;
  });

  // Side alignment observation markings (dark precision engraved collar bands on barrel)
  const guidePinGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(DIM.guidePinR, DIM.guidePinR, 1.32, 24);
    return g;
  }, []);

  const visibleGuidePins = useMemo(() => {
    return DIM.guidePinAngles.filter((a) => !isAngleClippedByCutaway(a, cutaway));
  }, [cutaway]);

  useEffect(() => {
    return () => {
      barrelGeo.dispose();
      pistonGeo.dispose();
      guidePinGeo.dispose();
    };
  }, [barrelGeo, guidePinGeo, pistonGeo]);

  useEffect(() => {
    return () => {
      barrelMaterials.forEach((m) => m.dispose());
      pistonMaterials.forEach((m) => m.dispose());
    };
  }, [barrelMaterials, pistonMaterials]);

  return (
    <group name="dac-cell-body-assembly">
      {/* Outer Stationary Barrel */}
      <InteractiveGroup partId="cell-body" position={[0, exp.barrelY, 0]}>
        <mesh
          geometry={barrelGeo}
          material={barrelMaterials}
          castShadow
          receiveShadow
        />

        {/* Hardened Ground Alignment Guide Dowel Pins seated in barrel */}
        {visibleGuidePins.map((angle, idx) => {
          const x = Math.cos(angle) * DIM.guidePinCircleR;
          const z = Math.sin(angle) * DIM.guidePinCircleR;
          return (
            <mesh
              key={idx}
              geometry={guidePinGeo}
              position={[x, 0.48, z]}
              castShadow
            >
              <meshStandardMaterial
                color={theme === 'paper' ? '#e2e8f0' : '#f1f5f9'}
                metalness={0.96}
                roughness={0.14}
                envMapIntensity={1.5}
              />
            </mesh>
          );
        })}

        {/* Machined alignment window trim rings around central radial observation belt */}
        {cutaway === 'none' &&
          [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((a, i) => (
            <group
              key={i}
              position={[Math.cos(a) * (DIM.bodyOuterR - 0.02), 0, Math.sin(a) * (DIM.bodyOuterR - 0.02)]}
              rotation={[0, -a + Math.PI / 2, 0]}
            >
              <mesh>
                <boxGeometry args={[0.72, 0.34, 0.06]} />
                <meshStandardMaterial
                  color={theme === 'paper' ? '#1e293b' : '#0f172a'}
                  metalness={0.75}
                  roughness={0.42}
                />
              </mesh>
            </group>
          ))}
      </InteractiveGroup>

      {/* Upper Precision Sliding Piston */}
      <InteractiveGroup partId="piston" position={[0, exp.pistonY + pistonShift, 0]}>
        <mesh
          geometry={pistonGeo}
          material={pistonMaterials}
          castShadow
          receiveShadow
        />
      </InteractiveGroup>
    </group>
  );
}
