import { Environment, ContactShadows } from '@react-three/drei'
import { useDacStore } from '../store/useDacStore'

/**
 * Simple reliable studio — no dual Environment, no reflector (stable).
 */
export function Studio({ mobile }: { mobile: boolean }) {
  const laserOn = useDacStore((s) => s.laserOn)

  return (
    <>
      <color attach="background" args={['#0b1018']} />
      <fog attach="fog" args={['#0b1018', 4.5, 14]} />

      <Environment
        preset="city"
        environmentIntensity={laserOn ? 0.7 : 0.9}
        background={false}
      />

      {/* Simple ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.72, 0]} receiveShadow>
        <circleGeometry args={[2.4, 48]} />
        <meshStandardMaterial color="#101820" metalness={0.45} roughness={0.65} />
      </mesh>

      {!mobile && (
        <ContactShadows
          position={[0, -0.71, 0]}
          opacity={0.45}
          scale={3}
          blur={2.4}
          far={1.8}
        />
      )}
    </>
  )
}
