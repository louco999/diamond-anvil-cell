import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { getCachedStudioPMREM } from '../../geometry/textures';
import { useDacStore } from '../../store/useDacStore';
import { computeExplosionOffsets, DIM } from '../../geometry/dimensions';

/**
 * Calibrated dual-theme studio rig with cached Procedural HDR Softbox PMREM Environment
 * and baked single-frame ContactShadows (frames={1}) for buttery 60 FPS on integrated GPUs.
 */
export function StudioEnvironment() {
  const { gl, scene, invalidate } = useThree();
  const theme = useDacStore((s) => s.theme);
  const cutaway = useDacStore((s) => s.cutaway);
  const explosion = useDacStore((s) => s.explosion);
  const xrdOn = useDacStore((s) => s.xrdOn);
  const isPaper = theme === 'paper';

  const envTexture = getCachedStudioPMREM(gl, theme);

  useEffect(() => {
    scene.environment = envTexture;
    scene.background = new THREE.Color(isPaper ? '#ffffff' : '#090d16');
    gl.toneMappingExposure = isPaper ? 0.98 : 1.18;
    invalidate();
  }, [envTexture, gl, invalidate, isPaper, scene]);

  const exp = computeExplosionOffsets(explosion);
  const floorY = xrdOn
    ? DIM.detectorY + exp.detectorY - 0.18
    : DIM.bodyBottomY + exp.barrelY - 0.12;

  // Bake single-frame contact shadows cleanly only when theme/cutaway/XRD/coarse explosion changes
  const shadowBakeKey = `${theme}-${cutaway}-${xrdOn}-${Math.round(explosion * 10)}`;

  useEffect(() => {
    const id = requestAnimationFrame(() => invalidate());
    return () => cancelAnimationFrame(id);
  }, [invalidate, shadowBakeKey]);

  return (
    <>
      {/* Studio key, rim, fill & zenith lights calibrated for high-contrast brushed steel on white paper */}
      <ambientLight
        intensity={isPaper ? 0.24 : 0.25}
        color={isPaper ? '#f8fafc' : '#cbd5e1'}
      />
      <hemisphereLight
        args={[
          isPaper ? '#ffffff' : '#dbeafe',
          isPaper ? '#94a3b8' : '#0f172a',
          isPaper ? 0.36 : 0.38,
        ]}
      />

      {/* Primary Key Softbox Directional Light (1024 shadow map + soft radius for iGPU speed) */}
      <directionalLight
        position={[5.8, 8.2, 5.2]}
        intensity={isPaper ? 1.45 : 2.0}
        color="#fffbf5"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={3}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0003}
        shadow-normalBias={0.015}
      />

      {/* Cool Rim Separation Light (back-left) */}
      <directionalLight
        position={[-6.2, 4.4, -4.8]}
        intensity={isPaper ? 0.75 : 1.3}
        color="#bae6fd"
      />

      {/* Subtle Front Fill to open cutaway shadows cleanly without washing out steel */}
      <directionalLight
        position={[-2.6, 1.5, 6.4]}
        intensity={isPaper ? 0.32 : 0.5}
        color="#f1f5f9"
      />

      {/* Under-bounce light so lower bevels & Boehler-Almax lower window stay readable */}
      <directionalLight
        position={[1.8, -5.5, 2.2]}
        intensity={isPaper ? 0.22 : 0.32}
        color={isPaper ? '#cbd5e1' : '#38bdf8'}
      />

      {/* Paper-white pure shadow catcher OR dark obsidian studio stage */}
      {isPaper ? (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, floorY, 0]}
          receiveShadow
          name="studio-shadow-catcher"
        >
          <planeGeometry args={[28, 28]} />
          <shadowMaterial transparent opacity={0.14} color="#0f172a" />
        </mesh>
      ) : (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, floorY, 0]}
          receiveShadow
          name="studio-dark-stage"
        >
          <circleGeometry args={[12, 48]} />
          <meshStandardMaterial
            color="#0b1120"
            metalness={0.35}
            roughness={0.78}
            envMapIntensity={0.6}
          />
        </mesh>
      )}

      {/* Baked once per layout change (frames={1}, resolution=256) — zero per-frame GPU overhead! */}
      <ContactShadows
        key={shadowBakeKey}
        frames={1}
        position={[0, floorY + 0.004, 0]}
        opacity={isPaper ? 0.26 : 0.5}
        scale={11}
        blur={2.2}
        far={5.5}
        resolution={256}
        color={isPaper ? '#1e293b' : '#000000'}
      />
    </>
  );
}
