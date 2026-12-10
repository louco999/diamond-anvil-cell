import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import {
  computeExplosionOffsets,
  DIM,
  seatTableY,
} from '../../geometry/dimensions';
import { createRevolvedSolidGeometry } from '../../geometry/revolvedSolid';
import { getProceduralPbrSet } from '../../geometry/textures';
import { InteractiveGroup, usePartHighlight } from './InteractiveGroup';

/**
 * Switchable Tungsten Carbide (WC-Co) Backing Plates / Seats:
 * - Boehler-Almax Conical 70°: 60° conical diamond-crown mating collar + full 70° conical XRD/laser window
 * - Standard Flat WC Seat: precision-lapped flat anvil table support + narrower 36° optical bore
 */
export function BackingSeats() {
  const cutaway = useDacStore((s) => s.cutaway);
  const explosion = useDacStore((s) => s.explosion);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const culetType = useDacStore((s) => s.culetType);
  const seatType = useDacStore((s) => s.seatType);
  const theme = useDacStore((s) => s.theme);

  const highlight = usePartHighlight('wc-seats');
  const pbr = useMemo(() => getProceduralPbrSet(), []);

  const exp = computeExplosionOffsets(explosion);
  const tableY = seatTableY(pressureGPa, culetType);

  const { upperGeo, lowerGeo } = useMemo(() => {
    const outerR = DIM.seatOuterR; // 0.64
    const h = DIM.seatH; // 0.44
    const ch = 0.022;

    // Build upper seat profile in local Y where y = 0 corresponds to diamond table plane!
    let upperProfile: Array<[number, number]>;
    if (seatType === 'boehler-almax') {
      // Conical collar drops down by collarDrop = 0.060 u to cradle the 16-facet diamond's conical crown
      const collarDrop = DIM.diamondH * 0.28; // ~0.060 u
      const rCollarTip = DIM.diamondGirdleR + 0.004; // 0.194 u
      const rTableSeat = DIM.diamondTableR_BA - 0.002; // 0.153 u
      const rOuterOpening = rTableSeat + h * 0.7002; // exact 70° (±35°) full opening -> ~0.461 u

      upperProfile = [
        [rCollarTip, -collarDrop],
        [outerR - ch, -collarDrop],
        [outerR, -collarDrop + ch],
        [outerR, h - ch],
        [outerR - ch, h],
        [rOuterOpening + 0.015, h],
        [rOuterOpening, h - 0.012],
        // 70° conical optical/XRD aperture wall
        [rTableSeat, 0],
        // 60° Boehler-Almax conical diamond-cradle pocket
        [rCollarTip, -collarDrop],
      ];
    } else {
      // Standard Flat WC backing plate: flat lapped face at y = 0 supporting wide Drukker table
      const rInnerBore = 0.072; // 1.44 mm Ø optical bore
      const rOuterOpening = rInnerBore + h * 0.34; // ~38° full opening cone (~0.222 u)

      upperProfile = [
        [rInnerBore, 0],
        [outerR - ch, 0],
        [outerR, ch],
        [outerR, h - ch],
        [outerR - ch, h],
        [rOuterOpening + 0.015, h],
        [rOuterOpening, h - 0.012],
        [rInnerBore, 0],
      ];
    }

    // Exact Y-mirror profile for lower seat so cutaway section planes align identically with upper seat!
    const lowerProfile: Array<[number, number]> = upperProfile.map(([r, y]) => [r, -y]);

    return {
      upperGeo: createRevolvedSolidGeometry(upperProfile, {
        segments: 72,
        cutaway,
        creaseAngleDeg: 22,
        uvScale: 1.4,
      }),
      lowerGeo: createRevolvedSolidGeometry(lowerProfile, {
        segments: 72,
        cutaway,
        creaseAngleDeg: 22,
        uvScale: 1.4,
      }),
    };
  }, [cutaway, seatType]);

  const materials = useMemo(() => {
    const isPaper = theme === 'paper';
    const outer = new THREE.MeshStandardMaterial({
      color: isPaper ? '#363f4b' : '#2a3340',
      metalness: 0.76,
      roughness: 0.36,
      roughnessMap: pbr.wcRoughness,
      bumpMap: pbr.wcBump,
      bumpScale: 0.003,
      envMapIntensity: isPaper ? 1.25 : 1.4,
    });
    const section = new THREE.MeshStandardMaterial({
      color: isPaper ? '#4b5563' : '#3b4656',
      metalness: 0.62,
      roughness: 0.42,
      bumpMap: pbr.sectionHatchBump,
      bumpScale: 0.005,
      envMapIntensity: isPaper ? 1.05 : 1.15,
    });
    return [outer, section];
  }, [pbr, theme]);

  materials.forEach((m) => {
    m.emissive.set(highlight.emissiveColor);
    m.emissiveIntensity = highlight.emissiveIntensity;
  });

  useEffect(() => {
    return () => {
      upperGeo.dispose();
      lowerGeo.dispose();
    };
  }, [lowerGeo, upperGeo]);

  useEffect(() => {
    return () => {
      materials.forEach((m) => m.dispose());
    };
  }, [materials]);

  return (
    <InteractiveGroup partId="wc-seats">
      {/* Upper WC Backing Seat */}
      <mesh
        geometry={upperGeo}
        material={materials}
        position={[0, tableY + exp.upperSeatY, 0]}
        castShadow
        receiveShadow
      />

      {/* Lower WC Backing Seat */}
      <mesh
        geometry={lowerGeo}
        material={materials}
        position={[0, -tableY + exp.lowerSeatY, 0]}
        castShadow
        receiveShadow
      />
    </InteractiveGroup>
  );
}
