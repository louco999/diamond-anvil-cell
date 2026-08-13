import { useMemo } from 'react'
import * as THREE from 'three'
import { InteractivePart } from '../InteractivePart'
import { useDacStore, layerExplosion } from '../../store/useDacStore'
import { COLORS } from '../../geometry/materials'
import { createFacetedAnvilGeometry } from '../../geometry/diamondAnvil'
import { LAYOUT, culetGap, culetWorldY } from '../../geometry/layout'

/**
 * Opposing diamond anvils — stable MeshPhysicalMaterial (no transmission FBO).
 * Looks like glass without crashing some GPUs.
 */
export function Diamonds() {
  const visible = useDacStore((s) => s.layerVisible.diamonds)
  const explosion = useDacStore((s) => s.explosion)
  const pressureGPa = useDacStore((s) => s.pressureGPa)
  const exp = layerExplosion(explosion, 1)

  const gap = culetGap(pressureGPa)
  const { lower: yLo, upper: yHi } = culetWorldY(pressureGPa)

  const geo = useMemo(() => createFacetedAnvilGeometry(), [])
  const edgeLines = useMemo(() => new THREE.EdgesGeometry(geo, 16), [geo])

  const glass = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#e4f3fc',
        metalness: 0.02,
        roughness: 0.08,
        transmission: 0.65,
        thickness: 0.5,
        ior: 2.3,
        transparent: true,
        opacity: 0.95,
        envMapIntensity: 1.35,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        side: THREE.FrontSide,
      }),
    [],
  )

  const lineMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#9fd4f0',
        transparent: true,
        opacity: 0.4,
      }),
    [],
  )

  if (!visible) return null

  const explode = exp * 0.35

  const Anvil = ({ y, flip }: { y: number; flip: boolean }) => (
    <group position={[0, y, 0]} rotation={flip ? [Math.PI, 0, 0] : [0, 0, 0]}>
      <mesh geometry={geo} material={glass} castShadow />
      <lineSegments geometry={edgeLines} material={lineMat} scale={1.003} />
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[LAYOUT.culetR * 0.98, 40]} />
        <meshPhysicalMaterial
          color="#ffffff"
          metalness={0}
          roughness={0.05}
          transparent
          opacity={0.85}
          envMapIntensity={1.2}
        />
      </mesh>
      <mesh position={[0, LAYOUT.diamondH - 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[LAYOUT.tableR * 0.25, LAYOUT.tableR * 0.98, 40]} />
        <meshStandardMaterial
          color="#e8f4fc"
          metalness={0.1}
          roughness={0.15}
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )

  return (
    <InteractivePart partId="diamonds">
      <Anvil y={yLo - explode} flip />
      <Anvil y={yHi + explode} flip={false} />

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[LAYOUT.culetR * 1.25, LAYOUT.culetR * 1.7, 40]} />
        <meshBasicMaterial
          color={COLORS.highlight}
          transparent
          opacity={0.28}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <cylinderGeometry args={[LAYOUT.culetR * 0.45, LAYOUT.culetR * 0.45, gap * 0.88, 16]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.1} depthWrite={false} />
      </mesh>
    </InteractivePart>
  )
}
