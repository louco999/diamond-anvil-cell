import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useDacStore } from '../../store/useDacStore'
import { LAYOUT, tableWorldY } from '../../geometry/layout'

/**
 * Quiet continuous laser through both diamonds.
 * Subtle glow — must not wash out the apparatus.
 */
export function LaserHeating() {
  const laserOn = useDacStore((s) => s.laserOn)
  const temperatureK = useDacStore((s) => s.temperatureK)
  const pressureGPa = useDacStore((s) => s.pressureGPa)

  const coreMat = useRef<THREE.MeshBasicMaterial>(null)
  const sheathMat = useRef<THREE.MeshBasicMaterial>(null)
  const hotMat = useRef<THREE.MeshBasicMaterial>(null)

  const tables = tableWorldY(pressureGPa)
  const leak = 0.38
  const yTop = tables.upper + leak
  const yBot = tables.lower - leak
  const length = yTop - yBot
  const midY = (yTop + yBot) / 2

  useFrame(() => {
    if (!laserOn) return
    const heat = Math.min(1, Math.max(0, (temperatureK - 400) / 2200))
    // No flicker — steady beam only
    if (coreMat.current) coreMat.current.opacity = 0.75 + heat * 0.1
    if (sheathMat.current) sheathMat.current.opacity = 0.12 + heat * 0.08
    if (hotMat.current) hotMat.current.opacity = 0.28 + heat * 0.22
  })

  if (!laserOn) return null

  const heat = Math.min(1, Math.max(0, (temperatureK - 400) / 2200))

  return (
    <group name="LaserBeam">
      {/* One continuous thin beam, top → bottom */}
      <group position={[0, midY, 0]}>
        {/* Soft outer sheath — very low opacity */}
        <mesh renderOrder={1}>
          <cylinderGeometry args={[0.008, 0.008, length, 16, 1, true]} />
          <meshBasicMaterial
            ref={sheathMat}
            color="#ff5570"
            transparent
            opacity={0.14}
            depthWrite={false}
            depthTest
            side={THREE.DoubleSide}
            toneMapped
          />
        </mesh>
        {/* Beam body */}
        <mesh renderOrder={2}>
          <cylinderGeometry args={[0.0028, 0.0028, length, 12, 1, true]} />
          <meshBasicMaterial
            color="#ff8899"
            transparent
            opacity={0.45}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped
          />
        </mesh>
        {/* Core needle */}
        <mesh renderOrder={3}>
          <cylinderGeometry args={[0.0012, 0.0012, length, 8, 1, true]} />
          <meshBasicMaterial
            ref={coreMat}
            color="#ffe8ee"
            transparent
            opacity={0.8}
            depthWrite={false}
            toneMapped
          />
        </mesh>
      </group>

      {/* Quiet exit discs — no strobe flares */}
      <mesh position={[0, yTop, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.012, 0.022, 24]} />
        <meshBasicMaterial
          color="#ff6688"
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped
        />
      </mesh>
      <mesh position={[0, yBot, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.012, 0.022, 24]} />
        <meshBasicMaterial
          color="#ff6688"
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped
        />
      </mesh>

      {/* Small steady hot-spot at sample — does not fill the screen */}
      <mesh position={[0, 0, 0]} renderOrder={4}>
        <sphereGeometry args={[LAYOUT.culetR * 0.28, 16, 12]} />
        <meshBasicMaterial
          ref={hotMat}
          color={heat > 0.5 ? '#ffaa77' : '#ff6644'}
          transparent
          opacity={0.35}
          depthWrite={false}
          toneMapped
        />
      </mesh>

      {/* Soft fill light only — low enough to keep diamonds readable */}
      <pointLight
        position={[0, 0, 0]}
        color="#ff8866"
        intensity={0.25 + heat * 0.35}
        distance={0.7}
        decay={2}
      />
    </group>
  )
}
