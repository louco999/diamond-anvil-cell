import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import {
  culetGapWorld,
  sampleChamberRadius,
} from '../../geometry/dimensions';
import {
  blackbodyGlowStrength,
  blackbodyHex,
  computeRubyReadout,
  MEDIUM_INFO,
} from '../../physics/rubyScale';
import { getProceduralPbrSet } from '../../geometry/textures';
import { InteractiveGroup, usePartHighlight } from './InteractiveGroup';

/**
 * Micro-Scale Sample Chamber Assembly (Hero Detail in Culet Core Zoom):
 * - Central Sample Disc (compresses with pressure + displays localized Planck blackbody thermal incandescence!)
 * - Upper & Lower translucent KCl / MgO thermal insulation plates (prevents diamond heat-sinking in LH-DAC!)
 * - Pressure-Transmitting Medium (He / Ne / MeOH:EtOH / NaCl / KCl) filling chamber with subtle translucent meniscus
 * - Glowing Cr3+:Al2O3 Ruby Micro-Sphere (shifts visibly deeper crimson as pressure increases!)
 * - Polished Au/Pt X-Ray Calibrant Foil Flake
 */
export function SampleAssembly() {
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const temperatureK = useDacStore((s) => s.temperatureK);
  const laserOn = useDacStore((s) => s.laserOn);
  const culetType = useDacStore((s) => s.culetType);
  const medium = useDacStore((s) => s.medium);
  const rubyScale = useDacStore((s) => s.rubyScale);
  const theme = useDacStore((s) => s.theme);

  const sampleHi = usePartHighlight('sample-chamber');
  const rubyHi = usePartHighlight('ruby');
  const pbr = useMemo(() => getProceduralPbrSet(), []);

  const hotspotTopRef = useRef<THREE.Mesh>(null);
  const hotspotBotRef = useRef<THREE.Mesh>(null);
  const rubyGlowRef = useRef<THREE.MeshStandardMaterial>(null);

  const gap = culetGapWorld(pressureGPa, culetType);
  const chamberR = sampleChamberRadius(pressureGPa, culetType);

  // Sample + KCl insulator vertical layering inside the chamber gap:
  // [lower diamond] -> [lower KCl 26%] -> [sample disc 42%] -> [upper KCl 26%] -> [upper diamond]
  const sampleH = gap * 0.42;
  const kclH = gap * 0.25;
  const kclCenterY = sampleH * 0.5 + kclH * 0.5 + gap * 0.015;
  const sampleR = chamberR * 0.48;
  const kclR = chamberR * 0.78;

  // Ruby micro-sphere & Au calibrant foil flake placed cleanly beside the sample inside the chamber
  const rubyR = Math.min(gap * 0.34, chamberR * 0.16);
  const rubyPos: [number, number, number] = [-chamberR * 0.64, 0, chamberR * 0.28];
  const auPos: [number, number, number] = [chamberR * 0.64, -sampleH * 0.15, -chamberR * 0.22];

  const medInfo = MEDIUM_INFO[medium];
  const rubyReadout = computeRubyReadout(pressureGPa, rubyScale, medium);
  const glowStrength = blackbodyGlowStrength(temperatureK, laserOn);
  const bbHex = blackbodyHex(temperatureK);

  // Subtle ambient compression color tint of metallic/mineral sample (Fe-MgSiO3 dark metallic slate)
  const pNorm = Math.min(1, pressureGPa / 200);
  const sampleBaseColor = useMemo(() => {
    const c = new THREE.Color(theme === 'paper' ? '#334155' : '#475569');
    if (glowStrength > 0.05) {
      c.lerp(new THREE.Color(bbHex), glowStrength * 0.65);
    }
    return c;
  }, [bbHex, glowStrength, theme]);

  // Subtle thermal shimmer only during active frames (never wakes idle GPU!)
  useFrame(({ clock }) => {
    const { simRunning, autoRotate } = useDacStore.getState();
    const t = simRunning || autoRotate ? clock.getElapsedTime() : 0;
    const pulse = simRunning || autoRotate ? 1 + Math.sin(t * 6.0) * 0.04 : 1;
    if (hotspotTopRef.current) {
      hotspotTopRef.current.scale.setScalar(pulse);
    }
    if (hotspotBotRef.current) {
      hotspotBotRef.current.scale.setScalar(pulse);
    }
    if (rubyGlowRef.current) {
      rubyGlowRef.current.emissiveIntensity =
        (theme === 'paper' ? 0.95 : 1.45) +
        (simRunning || autoRotate ? Math.sin(t * 3.5) * 0.15 : 0) +
        (rubyHi.isSelected ? 0.5 : 0);
    }
  });

  const hotspotRadius = sampleR * (0.78 + 0.35 * glowStrength);

  return (
    <group name="dac-sample-chamber-core">
      {/* Sample + KCl Insulators + PTM Fluid + Au Calibrant */}
      <InteractiveGroup partId="sample-chamber">
        {/* Pressure-Transmitting Medium (PTM) Cavity Fill */}
        <mesh renderOrder={1}>
          <cylinderGeometry args={[chamberR * 0.985, chamberR * 0.985, gap * 0.94, 40]} />
          <meshPhysicalMaterial
            color={medInfo.color}
            roughness={0.08}
            metalness={0.0}
            ior={1.34}
            transparent
            opacity={theme === 'paper' ? medInfo.opacity * 1.15 : medInfo.opacity}
            depthWrite={false}
          />
        </mesh>

        {/* Upper KCl / MgO Thermal Insulation Plate */}
        <mesh position={[0, kclCenterY, 0]} renderOrder={1}>
          <cylinderGeometry args={[kclR, kclR, kclH, 32]} />
          <meshPhysicalMaterial
            color={theme === 'paper' ? '#e2eef8' : '#cbd5e1'}
            roughness={0.14}
            metalness={0.02}
            ior={1.49}
            transparent
            opacity={0.42}
            depthWrite={false}
            emissive={glowStrength > 0.1 ? bbHex : sampleHi.emissiveColor}
            emissiveIntensity={
              glowStrength > 0.1 ? glowStrength * 0.35 : sampleHi.emissiveIntensity
            }
          />
        </mesh>

        {/* Lower KCl / MgO Thermal Insulation Plate */}
        <mesh position={[0, -kclCenterY, 0]} renderOrder={1}>
          <cylinderGeometry args={[kclR, kclR, kclH, 32]} />
          <meshPhysicalMaterial
            color={theme === 'paper' ? '#e2eef8' : '#cbd5e1'}
            roughness={0.14}
            metalness={0.02}
            ior={1.49}
            transparent
            opacity={0.42}
            depthWrite={false}
            emissive={glowStrength > 0.1 ? bbHex : sampleHi.emissiveColor}
            emissiveIntensity={
              glowStrength > 0.1 ? glowStrength * 0.35 : sampleHi.emissiveIntensity
            }
          />
        </mesh>

        {/* Central Compressed Sample Disc */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[sampleR * (1 - pNorm * 0.08), sampleR * (1 - pNorm * 0.08), sampleH, 32]} />
          <meshStandardMaterial
            color={sampleBaseColor}
            metalness={0.65}
            roughness={0.34}
            emissive={glowStrength > 0.05 ? bbHex : sampleHi.emissiveColor}
            emissiveIntensity={
              glowStrength > 0.05
                ? 0.4 + glowStrength * (theme === 'paper' ? 1.8 : 2.6)
                : sampleHi.emissiveIntensity
            }
            toneMapped={glowStrength < 0.4}
          />
        </mesh>

        {/* Localized Double-Sided Planck Blackbody Thermal Hotspot on Top & Bottom Sample Faces */}
        {glowStrength > 0.02 && (
          <>
            <mesh
              ref={hotspotTopRef}
              position={[0, sampleH * 0.515, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={6}
            >
              <planeGeometry args={[hotspotRadius * 2, hotspotRadius * 2]} />
              <meshBasicMaterial
                map={pbr.hotspotMap}
                color={bbHex}
                transparent
                opacity={Math.min(1, 0.35 + glowStrength * 0.72)}
                blending={theme === 'paper' ? THREE.NormalBlending : THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <mesh
              ref={hotspotBotRef}
              position={[0, -sampleH * 0.515, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              renderOrder={6}
            >
              <planeGeometry args={[hotspotRadius * 2, hotspotRadius * 2]} />
              <meshBasicMaterial
                map={pbr.hotspotMap}
                color={bbHex}
                transparent
                opacity={Math.min(1, 0.35 + glowStrength * 0.72)}
                blending={theme === 'paper' ? THREE.NormalBlending : THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            {/* Subtle glowing incandescent core aura right at the laser waist */}
            <mesh renderOrder={7}>
              <sphereGeometry args={[sampleR * (0.42 + 0.25 * glowStrength), 20, 16]} />
              <meshBasicMaterial
                color={bbHex}
                transparent
                opacity={glowStrength * (theme === 'paper' ? 0.38 : 0.48)}
                blending={theme === 'paper' ? THREE.NormalBlending : THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </>
        )}

        {/* Au / Pt Metallic X-Ray Pressure Calibrant Foil Flake */}
        <mesh position={auPos} rotation={[0.08, 0.5, -0.05]}>
          <cylinderGeometry args={[rubyR * 1.15, rubyR * 1.15, sampleH * 0.38, 6]} />
          <meshStandardMaterial
            color="#f5c542"
            metalness={0.96}
            roughness={0.18}
            envMapIntensity={1.6}
            emissive="#b45309"
            emissiveIntensity={0.12}
          />
        </mesh>
      </InteractiveGroup>

      {/* Glowing Cr3+:Al2O3 Ruby Fluorescence Calibrant Micro-Sphere */}
      <InteractiveGroup partId="ruby">
        <mesh position={rubyPos} renderOrder={4}>
          <sphereGeometry args={[rubyR, 24, 18]} />
          <meshStandardMaterial
            ref={rubyGlowRef}
            color={rubyReadout.visualHex}
            metalness={0.12}
            roughness={0.16}
            emissive={rubyReadout.visualHex}
            emissiveIntensity={theme === 'paper' ? 0.95 : 1.45}
            toneMapped={false}
          />
        </mesh>
      </InteractiveGroup>
    </group>
  );
}
