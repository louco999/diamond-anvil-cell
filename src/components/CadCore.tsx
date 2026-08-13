import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import * as THREE from 'three'

const base = import.meta.env.BASE_URL || '/'

/**
 * FreeCAD core mesh — simple physical material (stable).
 */
export function CadCore() {
  const core = useLoader(STLLoader, `${base}cad/DAC_core_opposing_anvils.stl`)

  const coreGeo = useMemo(() => {
    const g = core.clone()
    g.computeVertexNormals()
    g.center()
    g.scale(0.055, 0.055, 0.055)
    g.rotateX(-Math.PI / 2)
    return g
  }, [core])

  return (
    <group name="CadCoreOnly">
      <mesh geometry={coreGeo} castShadow>
        <meshPhysicalMaterial
          color="#dff0fa"
          metalness={0.05}
          roughness={0.12}
          transmission={0.55}
          thickness={0.4}
          ior={2.2}
          transparent
          opacity={0.95}
          envMapIntensity={1.2}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.05, 0.1, 40]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.4}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}
