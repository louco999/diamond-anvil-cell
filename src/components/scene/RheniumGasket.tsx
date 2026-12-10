import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import {
  computeExplosionOffsets,
  culetGapWorld,
  culetRadii,
  DIM,
  sampleChamberRadius,
} from '../../geometry/dimensions';
import { createRevolvedSolidGeometry } from '../../geometry/revolvedSolid';
import { getProceduralPbrSet } from '../../geometry/textures';
import { InteractiveGroup, usePartHighlight } from './InteractiveGroup';

/**
 * Pre-Indented Rhenium (Re) Metallic Foil Gasket.
 *
 * Features:
 * - Authentic concave upper & lower pre-indentation craters conforming smoothly to the
 *   diamond culet, optional 8.5° bevel, and steep pavilion shoulder
 * - Raised extruded Re material bulge ring around the crater rim (classic plastic flow)
 * - Clean laser-drilled central sample chamber hole that thins & radially contracts under pressure
 * - Solid cross-section cut faces in 90° and 180° cutaway views!
 */
export function RheniumGasket() {
  const cutaway = useDacStore((s) => s.cutaway);
  const explosion = useDacStore((s) => s.explosion);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const culetType = useDacStore((s) => s.culetType);
  const theme = useDacStore((s) => s.theme);

  const highlight = usePartHighlight('gasket');
  const pbr = useMemo(() => getProceduralPbrSet(), []);
  const exp = computeExplosionOffsets(explosion);

  // Quantize pressure slightly (0.5 GPa steps) for smooth dynamic thinning without excessive geometry churn
  const pQuant = Math.round(pressureGPa * 2) / 2;

  const gasketGeo = useMemo(() => {
    const gapHalf = culetGapWorld(pQuant, culetType) * 0.5;
    const { flatR, outerR: bevelOuterR, bevelH } = culetRadii(culetType);
    const holeR = sampleChamberRadius(pQuant, culetType);

    const rOuter = DIM.gasketOuterR; // 0.34 u (6.8 mm Ø)
    const halfOuterT = DIM.gasketOuterT * 0.5; // 0.0125 u (125 µm half-thickness -> 250 µm foil)
    const bulgeHalfT = halfOuterT * 1.16; // plastic flow rim bulge!

    // Match the diamond lower pavilion slope with strict micron clearance so gasket never clips facets
    const pavSlope =
      ((DIM.diamondH * 0.67 - bevelH) / Math.max(0.001, DIM.diamondGirdleR - bevelOuterR)) * 0.82;
    const yAtBevelEdge = gapHalf + bevelH;
    // Where pavilion crater rises back up to the extruded rim thickness:
    const rCraterRim = Math.min(
      rOuter * 0.62,
      bevelOuterR + Math.max(0.01, (bulgeHalfT - yAtBevelEdge) / Math.max(0.55, pavSlope)),
    );
    const rBulgeOuter = Math.min(rOuter * 0.78, rCraterRim + 0.032);

    // Closed CCW 2D profile (r, y) for symmetrical upper & lower indentation craters
    const profile: Array<[number, number]> = [
      // Laser-drilled central chamber wall (vertical cylinder from -gapHalf to +gapHalf)
      [holeR, -gapHalf],
      // Lower flat culet indentation zone
      [flatR, -gapHalf],
    ];

    if (bevelH > 1e-6 && bevelOuterR > flatR + 1e-6) {
      profile.push([bevelOuterR, -yAtBevelEdge]);
    }

    profile.push(
      // Lower concave pavilion crater rising out to extruded bulge rim
      [rCraterRim, -bulgeHalfT],
      [rBulgeOuter, -halfOuterT * 1.03],
      // Outer foil disc rim with micro-chamfer
      [rOuter - 0.004, -halfOuterT],
      [rOuter, -halfOuterT + 0.003],
      [rOuter, halfOuterT - 0.003],
      [rOuter - 0.004, halfOuterT],
      // Upper extruded bulge rim & concave pavilion crater
      [rBulgeOuter, halfOuterT * 1.03],
      [rCraterRim, bulgeHalfT],
    );

    if (bevelH > 1e-6 && bevelOuterR > flatR + 1e-6) {
      profile.push([bevelOuterR, yAtBevelEdge]);
    }

    profile.push(
      // Upper flat culet indentation back to chamber hole wall
      [flatR, gapHalf],
      [holeR, gapHalf],
    );

    return createRevolvedSolidGeometry(profile, {
      segments: 72,
      cutaway,
      creaseAngleDeg: 35,
      uvScale: 3.5,
    });
  }, [cutaway, culetType, pQuant]);

  useEffect(() => {
    return () => {
      gasketGeo.dispose();
    };
  }, [gasketGeo]);

  const materials = useMemo(() => {
    const isPaper = theme === 'paper';
    const outer = new THREE.MeshStandardMaterial({
      color: isPaper ? '#938577' : '#a89a8c',
      metalness: 0.84,
      roughness: 0.3,
      roughnessMap: pbr.rheniumRoughness,
      envMapIntensity: isPaper ? 1.25 : 1.38,
    });
    const section = new THREE.MeshStandardMaterial({
      color: isPaper ? '#b4a595' : '#bfb1a2',
      metalness: 0.72,
      roughness: 0.38,
      bumpMap: pbr.sectionHatchBump,
      bumpScale: 0.003,
      envMapIntensity: isPaper ? 1.05 : 1.18,
    });
    return [outer, section];
  }, [pbr, theme]);

  materials.forEach((m) => {
    m.emissive.set(highlight.emissiveColor);
    m.emissiveIntensity = highlight.emissiveIntensity;
  });

  useEffect(() => {
    return () => {
      materials.forEach((m) => m.dispose());
    };
  }, [materials]);

  return (
    <InteractiveGroup partId="gasket" position={[0, exp.gasketY, 0]}>
      <mesh
        geometry={gasketGeo}
        material={materials}
        castShadow
        receiveShadow
      />
    </InteractiveGroup>
  );
}
