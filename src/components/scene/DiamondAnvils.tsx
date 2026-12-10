import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import {
  computeExplosionOffsets,
  culetGapWorld,
} from '../../geometry/dimensions';
import { createGemDiamondBundle } from '../../geometry/diamondGeometry';
import { InteractiveGroup, usePartHighlight } from './InteractiveGroup';

/**
 * Dual Opposing Gem-Quality 16-Facet Type IIa Diamond Anvils.
 *
 * Engineered to gleam crystal-clear on BOTH pure white Paper (#ffffff) AND Obsidian Dark (#090d16),
 * while remaining 100% optically transparent to internal laser beams, KCl plates, and ruby fluorescence:
 * - Two-pass physical rendering (subtle BackSide internal body + high-IOR 2.417 iridescence FrontSide facets)
 * - Razor-sharp flat-faceted per-face specular normals (zero muddy smoothing)
 * - Crisp hairline EdgesGeometry facet lines + subtle prismatic dispersion accents on pavilion ridges
 */
export function DiamondAnvils() {
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const culetType = useDacStore((s) => s.culetType);
  const seatType = useDacStore((s) => s.seatType);
  const explosion = useDacStore((s) => s.explosion);
  const theme = useDacStore((s) => s.theme);

  const highlight = usePartHighlight('diamonds');
  const isPaper = theme === 'paper';

  const bundle = useMemo(
    () => createGemDiamondBundle(culetType, seatType),
    [culetType, seatType],
  );

  useEffect(() => {
    return () => {
      bundle.solid.dispose();
      bundle.edges.dispose();
      bundle.pavilionAccentEdges.dispose();
    };
  }, [bundle]);

  const exp = computeExplosionOffsets(explosion);
  const gapHalf = culetGapWorld(pressureGPa, culetType) * 0.5;

  // Render helper for a single diamond anvil (upper: tip down; lower: rotated 180° around X -> tip up!)
  const renderDiamond = (isLower: boolean) => {
    const yPos = isLower
      ? -gapHalf + exp.lowerDiamondY
      : gapHalf + exp.upperDiamondY;
    const rotX = isLower ? Math.PI : 0;

    return (
      <group
        position={[0, yPos, 0]}
        rotation={[rotX, 0, 0]}
        name={isLower ? 'diamond-lower' : 'diamond-upper'}
      >
        {/* Inner BackSide optical body for solid crystal depth & internal facet reflection */}
        <mesh geometry={bundle.solid} renderOrder={2}>
          <meshPhysicalMaterial
            color={isPaper ? '#bae6fd' : '#7dd3fc'}
            metalness={0.05}
            roughness={0.05}
            ior={2.417}
            reflectivity={1.0}
            clearcoat={0.9}
            clearcoatRoughness={0.04}
            transparent
            opacity={isPaper ? 0.24 : 0.18}
            side={THREE.BackSide}
            depthWrite={false}
            flatShading
            envMapIntensity={isPaper ? 1.85 : 2.1}
          />
        </mesh>

        {/* Primary FrontSide Type IIa Gem Diamond Shell (high-IOR Fresnel + prismatic iridescence) */}
        <mesh geometry={bundle.solid} renderOrder={3}>
          <meshPhysicalMaterial
            color={isPaper ? '#dff2fe' : '#e0f2fe'}
            metalness={0.04}
            roughness={0.025}
            ior={2.417}
            reflectivity={1.0}
            specularIntensity={1.0}
            specularColor="#ffffff"
            clearcoat={1.0}
            clearcoatRoughness={0.02}
            iridescence={0.72}
            iridescenceIOR={2.417}
            iridescenceThicknessRange={[180, 440]}
            transparent
            opacity={isPaper ? 0.44 : 0.34}
            side={THREE.FrontSide}
            depthWrite={false}
            flatShading
            envMapIntensity={isPaper ? 2.4 : 2.8}
            emissive={highlight.isHovered || highlight.isSelected ? highlight.emissiveColor : isPaper ? '#0284c7' : '#38bdf8'}
            emissiveIntensity={
              highlight.isHovered || highlight.isSelected
                ? highlight.emissiveIntensity + 0.14
                : isPaper
                  ? 0.04
                  : 0.08
            }
          />
        </mesh>

        {/* Crisp 16-facet hairline crystalline edges — guarantees diamond clarity even on #ffffff paper! */}
        <lineSegments geometry={bundle.edges} renderOrder={4}>
          <lineBasicMaterial
            color={isPaper ? '#0369a1' : '#7dd3fc'}
            transparent
            opacity={isPaper ? 0.56 : 0.58}
            depthWrite={false}
          />
        </lineSegments>

        {/* Subtle prismatic cyan-violet dispersion glint accents along alternating pavilion ridges */}
        <lineSegments geometry={bundle.pavilionAccentEdges} renderOrder={5}>
          <lineBasicMaterial
            color={isPaper ? '#38bdf8' : '#e0f2fe'}
            transparent
            opacity={isPaper ? 0.65 : 0.72}
            depthWrite={false}
          />
        </lineSegments>
      </group>
    );
  };

  return (
    <InteractiveGroup partId="diamonds">
      {renderDiamond(false)}
      {renderDiamond(true)}
    </InteractiveGroup>
  );
}
