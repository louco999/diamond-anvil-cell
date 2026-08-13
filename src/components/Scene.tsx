import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Html, Preload } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { DacApparatus } from './DacApparatus'
import { CadCore } from './CadCore'
import { Studio } from './Studio'
import { PostFX } from './PostFX'
import { useDacStore } from '../store/useDacStore'
import type { PartId } from '../types/parts'

const FOCUS_OFFSETS: Partial<Record<PartId, THREE.Vector3>> = {
  'drive-screws': new THREE.Vector3(0, 0.25, 0),
  seats: new THREE.Vector3(0, 0, 0),
  diamonds: new THREE.Vector3(0, 0, 0),
  gasket: new THREE.Vector3(0, 0, 0),
  'sample-chamber': new THREE.Vector3(0, 0, 0),
}

function SimulationTicker() {
  const tick = useDacStore((s) => s.tickSimulation)
  useFrame((_, dt) => {
    tick(Math.min(dt, 0.05))
  })
  return null
}

function FocusController() {
  const focusPart = useDacStore((s) => s.focusPart)
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const target = useRef(new THREE.Vector3(0, 0, 0))

  useEffect(() => {
    if (!focusPart) return
    target.current.copy(FOCUS_OFFSETS[focusPart] ?? new THREE.Vector3(0, 0, 0))
  }, [focusPart])

  useFrame(() => {
    if (!controls) return
    controls.target.lerp(target.current, 0.06)
    controls.update()
  })

  return null
}

function KeyLights({ mobile }: { mobile: boolean }) {
  return (
    <>
      <ambientLight intensity={0.65} color="#e0eaf5" />
      <hemisphereLight args={['#f0f6ff', '#1c2430', 0.7]} />
      <directionalLight
        position={[2.4, 4, 2.2]}
        intensity={1.7}
        color="#fff8f0"
        castShadow={!mobile}
        shadow-mapSize={[mobile ? 512 : 1024, mobile ? 512 : 1024]}
        shadow-camera-far={12}
        shadow-camera-near={0.2}
        shadow-camera-left={-1.8}
        shadow-camera-right={1.8}
        shadow-camera-top={1.8}
        shadow-camera-bottom={-1.8}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-2.4, 1.6, -2]} intensity={0.75} color="#9eb8d8" />
      <directionalLight position={[0, 3.5, 0]} intensity={0.55} color="#d0e8ff" />
      <directionalLight position={[0, -2.2, 0]} intensity={0.4} color="#a0b8d0" />
      <pointLight position={[0.8, 0.4, 1]} intensity={0.5} color="#ffffff" distance={3} />
    </>
  )
}

function Loader() {
  return (
    <Html center>
      <div className="canvas-loader">Loading Diamond Anvil Press…</div>
    </Html>
  )
}

export function Scene() {
  const isMobile = useDacStore((s) => s.isMobile)
  const viewMode = useDacStore((s) => s.viewMode)
  const clearSelection = useDacStore((s) => s.setSelectedPart)

  return (
    <Canvas
      className="dac-canvas"
      shadows={!isMobile}
      dpr={[1, 1.5]}
      camera={{
        position: [1.1, 0.4, 1.2],
        fov: 30,
        near: 0.02,
        far: 50,
      }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(new THREE.Color('#0b1018'))
      }}
      onPointerMissed={() => clearSelection(null)}
    >
      <Suspense fallback={<Loader />}>
        <Studio mobile={isMobile} />
        <KeyLights mobile={isMobile} />
        {viewMode === 'cad' ? <CadCore /> : <DacApparatus />}
        <SimulationTicker />
        <FocusController />
        <PostFX mobile={isMobile} />
        <Preload all />
      </Suspense>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={0.45}
        maxDistance={3.5}
        target={[0, 0.02, 0]}
        maxPolarAngle={Math.PI * 0.9}
        autoRotate
        autoRotateSpeed={0.3}
      />
    </Canvas>
  )
}
