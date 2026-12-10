import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import { StudioEnvironment } from './StudioEnvironment';
import { DacAssembly } from './DacAssembly';
import { CadCoreView } from './CadCoreView';
import { CameraRig } from './CameraRig';

function CanvasLoader() {
  return (
    <Html center>
      <div className="canvas-loader">Initializing LH-DAC Studio…</div>
    </Html>
  );
}

export function DacCanvas() {
  const viewMode = useDacStore((s) => s.viewMode);
  const setSelectedPart = useDacStore((s) => s.setSelectedPart);

  return (
    <Canvas
      className="dac-canvas"
      frameloop="demand"
      shadows="soft"
      dpr={[1, 1.5]}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.98,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
      }}
      onPointerMissed={() => setSelectedPart(null)}
    >
      <Suspense fallback={<CanvasLoader />}>
        <StudioEnvironment />
        <CameraRig />
        {viewMode === 'cad' ? <CadCoreView /> : <DacAssembly />}
      </Suspense>
    </Canvas>
  );
}
