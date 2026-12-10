import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
} from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import {
  CAMERA_PRESETS,
  getCalloutAnchors,
  MM_PER_UNIT,
} from '../../geometry/dimensions';
import { PART_META } from '../../types/dac';
import type { ProjectedCallout, ScaleBarMetrics } from '../../types/dac';
import { sceneBridge } from '../../utils/sceneBridge';

/** Standard publication scale-bar increments in millimeters (20 mm down to 10 µm) */
const NICE_BAR_MM = [
  20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01,
] as const;

function computeCalibratedScaleBar(
  worldUnitsPerPx: number,
  targetMinPx = 68,
  targetMaxPx = 148,
): ScaleBarMetrics {
  const mmPerPx = Math.max(1e-7, worldUnitsPerPx * MM_PER_UNIT);
  let chosenMm: number = NICE_BAR_MM[NICE_BAR_MM.length - 1];
  let chosenPx = chosenMm / mmPerPx;

  // Pick cleanest engineering bar length closest to ~105 px inside [targetMinPx, targetMaxPx]
  let bestScore = Infinity;
  for (const mm of NICE_BAR_MM) {
    const px = mm / mmPerPx;
    const inRange = px >= targetMinPx && px <= targetMaxPx;
    const score = Math.abs(px - 104) + (inRange ? 0 : 1000);
    if (score < bestScore) {
      bestScore = score;
      chosenMm = mm;
      chosenPx = px;
    }
  }

  const label =
    chosenMm >= 1
      ? `${chosenMm} mm`
      : `${Math.round(chosenMm * 1000)} µm`;

  return {
    worldUnitsPerPx,
    mmPerPx,
    barPx: Math.max(36, Math.min(220, chosenPx)),
    label,
    physicalMm: chosenMm,
  };
}

/**
 * Dual-Projection (Perspective / Orthographic) Smooth Camera Rig +
 * Live 3D->2D Callout Anchor Projector + Mathematically Calibrated Scale Bar Engine.
 */
export function CameraRig() {
  const { gl, scene, camera, size, invalidate } = useThree();

  const cameraPreset = useDacStore((s) => s.cameraPreset);
  const cameraProjection = useDacStore((s) => s.cameraProjection);
  const cameraTrigger = useDacStore((s) => s.cameraTrigger);
  const autoRotate = useDacStore((s) => s.autoRotate);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const perspRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orthoRef = useRef<THREE.OrthographicCamera | null>(null);

  // Smooth transition animation targets
  const animatingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(10.4, 4.9, 11.2));
  const goalTarget = useRef(new THREE.Vector3(0, 0.12, 0));
  const goalOrthoZoom = useRef(84);

  // Reusable scratch vectors (zero per-frame GC churn!)
  const scratchV = useRef(new THREE.Vector3());
  const prevHash = useRef('');

  // Wake frameloop="demand" whenever ANY DAC store state mutates or viewport resizes
  useEffect(() => {
    const unsub = useDacStore.subscribe(() => {
      invalidate();
    });
    invalidate();
    return unsub;
  }, [invalidate]);

  useEffect(() => {
    invalidate();
  }, [invalidate, size.height, size.width]);

  // Register live Three.js handles for 4K PNG figure exporter
  useEffect(() => {
    sceneBridge.registerRenderer({
      gl,
      scene,
      camera,
      getSize: () => ({ width: size.width, height: size.height }),
    });
    return () => {
      sceneBridge.registerRenderer(null);
    };
  }, [camera, gl, scene, size.height, size.width]);

  // Apply preset transition whenever preset or trigger updates
  useEffect(() => {
    const cfg = CAMERA_PRESETS[cameraPreset];
    goalPos.current.set(...cfg.position);
    goalTarget.current.set(...cfg.target);
    // Calibrate orthoZoom cleanly to actual viewport height (baseline 820px)
    goalOrthoZoom.current = cfg.orthoZoom * (size.height / 820);
    animatingRef.current = true;
    invalidate();
  }, [cameraPreset, cameraTrigger, invalidate, size.height]);

  // Sync pose cleanly when toggling Perspective <-> Orthographic manually (without clobbering preset transitions!)
  const prevProj = useRef(cameraProjection);
  useEffect(() => {
    if (prevProj.current === cameraProjection) return;
    prevProj.current = cameraProjection;

    const target = controlsRef.current?.target ?? goalTarget.current;
    if (cameraProjection === 'orthographic' && perspRef.current && orthoRef.current) {
      orthoRef.current.position.copy(perspRef.current.position);
      orthoRef.current.lookAt(target);
      const dist = perspRef.current.position.distanceTo(target);
      const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(perspRef.current.fov * 0.5));
      orthoRef.current.zoom = Math.max(15, size.height / Math.max(0.05, visH));
      orthoRef.current.updateProjectionMatrix();
      if (!animatingRef.current) {
        goalOrthoZoom.current = orthoRef.current.zoom;
      }
    } else if (cameraProjection === 'perspective' && perspRef.current && orthoRef.current) {
      perspRef.current.position.copy(orthoRef.current.position);
      perspRef.current.lookAt(target);
      perspRef.current.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    }
    invalidate();
  }, [cameraProjection, invalidate, size.height]);

  useFrame((_, dt) => {
    const controls = controlsRef.current;
    const alpha = 1 - Math.exp(-Math.min(dt, 0.05) * 7.5);

    if (animatingRef.current && controls) {
      camera.position.lerp(goalPos.current, alpha);
      controls.target.lerp(goalTarget.current, alpha);

      if (camera instanceof THREE.OrthographicCamera) {
        camera.zoom = THREE.MathUtils.lerp(camera.zoom, goalOrthoZoom.current, alpha);
        camera.updateProjectionMatrix();
      }
      controls.update();

      const posDone = camera.position.distanceTo(goalPos.current) < 0.008;
      const tgtDone = controls.target.distanceTo(goalTarget.current) < 0.006;
      const zoomDone =
        !(camera instanceof THREE.OrthographicCamera) ||
        Math.abs(camera.zoom - goalOrthoZoom.current) < 0.8;
      if (posDone && tgtDone && zoomDone) {
        animatingRef.current = false;
      } else {
        invalidate();
      }
    } else if (autoRotate && controls) {
      invalidate();
    }

    // Dirty-checked 3D->2D overlay projection & live calibrated scale bar (0 idle React re-renders)
    const state = useDacStore.getState();
    const target = controls ? controls.target : goalTarget.current;

    let worldUnitsPerPx: number;
    if (camera instanceof THREE.OrthographicCamera) {
      const visibleWorldH = (camera.top - camera.bottom) / Math.max(1e-4, camera.zoom);
      worldUnitsPerPx = visibleWorldH / Math.max(1, size.height);
    } else if (camera instanceof THREE.PerspectiveCamera) {
      const dist = Math.max(0.02, camera.position.distanceTo(target));
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const visibleWorldH = (2 * dist * Math.tan(vFovRad * 0.5)) / Math.max(1e-4, camera.zoom);
      worldUnitsPerPx = visibleWorldH / Math.max(1, size.height);
    } else {
      worldUnitsPerPx = 0.005;
    }

    const scaleBar = computeCalibratedScaleBar(worldUnitsPerPx);

    // Build compact dirty-check signature so we only notify React overlays when pixels or visibility change
    const visBits = Object.values(state.layerVisible)
      .map((v) => (v ? '1' : '0'))
      .join('');
    const camSig = `${camera.position.x.toFixed(3)},${camera.position.y.toFixed(3)},${camera.position.z.toFixed(3)}|${target.x.toFixed(3)},${target.y.toFixed(3)},${target.z.toFixed(3)}|${camera.zoom.toFixed(2)}|${size.width}x${size.height}|${state.pressureGPa.toFixed(1)}|${state.explosion.toFixed(3)}|${state.cutaway}|${state.culetType}|${state.seatType}|${state.laserOn}|${state.xrdOn}|${state.viewMode}|${visBits}`;

    if (camSig === prevHash.current) return;
    prevHash.current = camSig;

    const anchors = getCalloutAnchors(
      state.pressureGPa,
      state.culetType,
      state.seatType,
      state.explosion,
    );

    // In macro Culet Core zoom, show core-focused callouts clearly;
    // in opaque Full Cell (no cutaway, unexploded), hide interior parts enclosed by steel!
    const distToOrigin = camera.position.distanceTo(target);
    const isMacroZoom = distToOrigin < 1.85;
    const isOpaqueFullCell = state.cutaway === 'none' && state.explosion < 0.08;
    const camDirY = Math.abs(camera.position.y - target.y) / Math.max(0.001, distToOrigin);
    const isAxialLookDown = camDirY > 0.85;

    const macroParts = new Set([
      'wc-seats',
      'diamonds',
      'gasket',
      'sample-chamber',
      'ruby',
      'laser-beams',
      'xrd-cones',
    ]);
    const hiddenInOpaqueFullCell = new Set(
      isAxialLookDown
        ? ['gasket', 'ruby', 'sample-chamber']
        : ['wc-seats', 'diamonds', 'gasket', 'ruby', 'sample-chamber'],
    );

    const callouts: ProjectedCallout[] = [];
    for (const anchor of anchors) {
      if (state.viewMode !== 'studio') continue;
      if (!state.layerVisible[anchor.id]) continue;
      if (anchor.requiresLaser && !state.laserOn) continue;
      if (anchor.requiresXrd && !state.xrdOn) continue;
      if (isMacroZoom && !macroParts.has(anchor.id)) continue;
      if (isOpaqueFullCell && hiddenInOpaqueFullCell.has(anchor.id)) continue;

      const v = scratchV.current.set(...anchor.position).project(camera);
      const inFront = v.z >= -1 && v.z <= 1;
      const sx = (v.x * 0.5 + 0.5) * size.width;
      const sy = (-v.y * 0.5 + 0.5) * size.height;
      const inBounds = sx >= 16 && sx <= size.width - 16 && sy >= 16 && sy <= size.height - 16;

      const meta = PART_META[anchor.id];
      callouts.push({
        id: anchor.id,
        screenX: sx,
        screenY: sy,
        visible: inFront && inBounds,
        labelEn: meta.shortEn,
        labelZh: meta.shortZh,
        accent: meta.swatch,
        sideHint: anchor.sideHint,
      });
    }

    sceneBridge.publishOverlay({
      width: size.width,
      height: size.height,
      callouts,
      scaleBar,
    });
  });

  const isPersp = cameraProjection === 'perspective';

  return (
    <>
      <PerspectiveCamera
        ref={perspRef}
        makeDefault={isPersp}
        position={[10.4, 4.9, 11.2]}
        fov={28}
        near={0.002}
        far={90}
      />

      <OrthographicCamera
        ref={orthoRef}
        makeDefault={!isPersp}
        position={[10.4, 4.9, 11.2]}
        zoom={84}
        near={0.01}
        far={90}
      />

      <OrbitControls
        key={cameraProjection}
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.075}
        minDistance={0.09}
        maxDistance={34}
        minZoom={28}
        maxZoom={4200}
        maxPolarAngle={Math.PI * 0.96}
        autoRotate={autoRotate}
        autoRotateSpeed={0.55}
        onChange={() => {
          invalidate();
        }}
        onStart={() => {
          animatingRef.current = false;
          invalidate();
        }}
      />
    </>
  );
}
