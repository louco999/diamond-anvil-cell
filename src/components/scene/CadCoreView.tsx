import { useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';

const base = import.meta.env.BASE_URL || '/';

/**
 * Optional FreeCAD Core STL viewer preserving the original CAD artifact (`public/cad/DAC_core_opposing_anvils.stl`).
 */
export function CadCoreView() {
  const theme = useDacStore((s) => s.theme);
  const core = useLoader(STLLoader, `${base}cad/DAC_core_opposing_anvils.stl`);
  const isPaper = theme === 'paper';

  const { coreGeo, edgesGeo } = useMemo(() => {
    const g = core.clone();
    g.computeVertexNormals();
    g.center();
    // Scale FreeCAD mm core into the unified studio scene scale
    g.scale(0.18, 0.18, 0.18);
    g.rotateX(-Math.PI / 2);
    const e = new THREE.EdgesGeometry(g, 22);
    return { coreGeo: g, edgesGeo: e };
  }, [core]);

  return (
    <group name="FreeCAD-Core-STL">
      <mesh geometry={coreGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={isPaper ? '#cbd5e1' : '#94a3b8'}
          metalness={0.35}
          roughness={0.22}
          clearcoat={0.65}
          envMapIntensity={1.35}
        />
      </mesh>
      <lineSegments geometry={edgesGeo}>
        <lineBasicMaterial
          color={isPaper ? '#0f172a' : '#38bdf8'}
          transparent
          opacity={isPaper ? 0.25 : 0.35}
        />
      </lineSegments>
    </group>
  );
}
