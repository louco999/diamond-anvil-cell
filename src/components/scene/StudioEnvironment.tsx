import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { createStudioPMREM } from '../../geometry/textures';
import { useDacStore } from '../../store/useDacStore';
import { computeExplosionOffsets, DIM } from '../../geometry/dimensions';

/**
 * Calibrated dual-theme studio rig with 100% Procedural HDR Softbox PMREM Environment
 * (zero external HDR/network fetches).
 */
export function StudioEnvironment() {
  const { gl, scene } = useThree();
  const theme = useDacStore((s) => s.theme);
  const explosion = useDacStore((s) => s.explosion);
  const xrdOn = useDacStore((s) => s.xrdOn);
  const isPaper = theme === 'paper';

  const envTexture = useMemo(() => createStudioPMREM(gl, theme), [gl, theme]);

  useEffect(() => {
    const prevEnv = scene.environment;
    scene.environment = envTexture;
    scene.background = new THREE.Color(isPaper ? '#ffffff' : '#090d16');
    gl.toneMappingExposure = isPaper ? 1.08 : 1.2;

    return () => {
      scene.environment = prevEnv;
      envTexture.dispose();
    };
  }, [envTexture, gl, isPaper, scene]);

  const exp = computeExplosionOffsets(explosion);
  const floorY = (xrdOn ? DIM.detectorY + exp.detectorY - 0.18 : DIM.bodyBottomY + exp.barrelY - 0.12);

  return (
    <>
      {/* Studio key, rim, fill & zenith lights calibrated for KeyShot clarity */}
      <ambientLight intensity={isPaper ? 0.42 : 0.25} color={isPaper ? '#f8fafc' : '#cbd5e1'} />
      <hemisphereLight
        args={[
          isPaper ? '#ffffff' : '#dbeafe',
          isPaper ? '#cbd5e1' : '#0f172a',
          isPaper ? 0.55 : 0.4,
        ]}
      />

      {/* Primary Key Softbox Directional Light */}
      <directionalLight
        position={[5.8, 8.2, 5.2]}
        intensity={isPaper ? 1.85 : 2.1}
        color="#fffbf5"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.00025}
        shadow-normalBias={0.015}
      />

      {/* Cool Rim Separation Light (back-left) */}
      <directionalLight
        position={[-6.2, 4.4, -4.8]}
        intensity={isPaper ? 1.15 : 1.35}
        color="#bae6fd"
      />

      {/* Subtle Front Fill to open cutaway shadows cleanly */}
      <directionalLight
        position={[-2.6, 1.5, 6.4]}
        intensity={isPaper ? 0.65 : 0.55}
        color="#f1f5f9"
      />

      {/* Under-bounce light so lower bevels & Boehler-Almax lower window stay readable */}
      <directionalLight
        position={[1.8, -5.5, 2.2]}
        intensity={isPaper ? 0.45 : 0.35}
        color={isPaper ? '#e2e8f0' : '#38bdf8'}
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
          <shadowMaterial transparent opacity={0.13} color="#0f172a" />
        </mesh>
      ) : (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, floorY, 0]}
          receiveShadow
          name="studio-dark-stage"
        >
          <circleGeometry args={[12, 64]} />
          <meshStandardMaterial
            color="#0b1120"
            metalness={0.35}
            roughness={0.78}
            envMapIntensity={0.6}
          />
        </mesh>
      )}

      <ContactShadows
        position={[0, floorY + 0.004, 0]}
        opacity={isPaper ? 0.24 : 0.52}
        scale={11}
        blur={2.3}
        far={5.5}
        resolution={512}
        color={isPaper ? '#1e293b' : '#000000'}
      />
    </>
  );
}
