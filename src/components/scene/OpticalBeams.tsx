import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import {
  computeExplosionOffsets,
  DIM,
  sampleChamberRadius,
} from '../../geometry/dimensions';
import {
  blackbodyGlowStrength,
  blackbodyHex,
  computeXrdState,
} from '../../physics/rubyScale';
import { InteractiveGroup, usePartHighlight } from './InteractiveGroup';

/**
 * Generates an open hyperbolic Gaussian beam cone geometry:
 *   w(y) = w0 * sqrt(1 + (y / yR)^2)
 * spanning y in [yStart, yEnd] along +Y.
 */
function createGaussianConeGeometry(
  w0: number,
  yR: number,
  yStart: number,
  yEnd: number,
  radialSegments = 48,
  heightSegments = 36,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= heightSegments; i++) {
    const t = i / heightSegments;
    const y = yStart + (yEnd - yStart) * t;
    const w = w0 * Math.sqrt(1 + (y / yR) * (y / yR));
    pts.push(new THREE.Vector2(w, y));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an open diffraction cone expanding downward from y = 0 to y = yEnd (< 0)
 * at exact Bragg angle `twoThetaRad`.
 */
function createDebyeConeGeometry(
  twoThetaRad: number,
  yEnd: number,
  segments = 72,
): THREE.BufferGeometry {
  const len = Math.abs(yEnd);
  const rEnd = len * Math.tan(twoThetaRad);
  const pts = [new THREE.Vector2(0.0012, 0), new THREE.Vector2(rEnd, yEnd)];
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Renders live Debye-Scherrer 2D powder diffraction pattern onto a circular area detector texture!
 */
function drawDetectorCanvas(
  canvas: HTMLCanvasElement,
  ringRadiiNorm: Array<{ rNorm: number; relI: number; hkl: string; twoThetaDeg: number }>,
  isPaper: boolean,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = canvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.48;

  ctx.clearRect(0, 0, size, size);

  // Subtle scientific Pilatus / Mar345 active silicon panel substrate
  const bgGrad = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR);
  if (isPaper) {
    bgGrad.addColorStop(0, 'rgba(241, 245, 249, 0.88)');
    bgGrad.addColorStop(0.85, 'rgba(226, 232, 240, 0.82)');
    bgGrad.addColorStop(1, 'rgba(203, 213, 225, 0.92)');
  } else {
    bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
    bgGrad.addColorStop(0.85, 'rgba(15, 23, 42, 0.78)');
    bgGrad.addColorStop(1, 'rgba(30, 41, 59, 0.92)');
  }

  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // Subtle polar grid (crosshairs + 10° / 20° / 30° reference rings)
  ctx.strokeStyle = isPaper ? 'rgba(15, 23, 42, 0.11)' : 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.2;
  for (const frac of [0.33, 0.66, 0.96]) {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - maxR, cy);
  ctx.lineTo(cx + maxR, cy);
  ctx.moveTo(cx, cy - maxR);
  ctx.lineTo(cx, cy + maxR);
  ctx.stroke();

  // Live Birch-Murnaghan Debye-Scherrer diffraction rings
  for (const ring of ringRadiiNorm) {
    const rPx = ring.rNorm * maxR;
    if (rPx <= 4 || rPx >= maxR) continue;

    // Soft diffraction peak halo
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.strokeStyle = isPaper
      ? `rgba(2, 132, 199, ${0.25 + ring.relI * 0.25})`
      : `rgba(56, 189, 248, ${0.32 + ring.relI * 0.35})`;
    ctx.lineWidth = 7 + ring.relI * 4;
    ctx.stroke();

    // Razor-sharp Bragg intensity peak line
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.strokeStyle = isPaper
      ? `rgba(3, 105, 161, ${0.72 + ring.relI * 0.26})`
      : `rgba(186, 230, 253, ${0.75 + ring.relI * 0.25})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  // Central tungsten beamstop disc
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.085, 0, Math.PI * 2);
  ctx.fillStyle = isPaper ? '#334155' : '#020617';
  ctx.fill();
  ctx.strokeStyle = isPaper ? '#64748b' : '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/**
 * Optical & Synchrotron Beam Modes:
 * 1. Double-Sided Yb:YAG 1064 nm Converging Gaussian Laser Heating Cones
 * 2. Synchrotron 30 keV Monochromatic X-ray Micro-Beam + 3 Nested Debye-Scherrer Cones + 2D Area Detector
 */
export function OpticalBeams() {
  const laserOn = useDacStore((s) => s.laserOn);
  const xrdOn = useDacStore((s) => s.xrdOn);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const temperatureK = useDacStore((s) => s.temperatureK);
  const culetType = useDacStore((s) => s.culetType);
  const explosion = useDacStore((s) => s.explosion);
  const theme = useDacStore((s) => s.theme);

  const laserHi = usePartHighlight('laser-beams');
  const xrdHi = usePartHighlight('xrd-cones');

  const pulseGroupTop = useRef<THREE.Group>(null);
  const pulseGroupBot = useRef<THREE.Group>(null);
  const isPaper = theme === 'paper';

  const exp = computeExplosionOffsets(explosion);
  const chamberR = sampleChamberRadius(pressureGPa, culetType);
  const glowStrength = blackbodyGlowStrength(temperatureK, laserOn);
  const bbHex = blackbodyHex(temperatureK);

  // Laser beam reaches cleanly from outside both upper/lower 70° ports right onto the sample faces!
  const beamOuterY = 2.38 + exp.pistonY * 0.45;
  const waistR = Math.max(0.0014, chamberR * 0.28); // ~20 µm diffraction-limited focal waist!
  // Rayleigh range chosen so beam diverges nicely inside the 70° Boehler-Almax window (half-angle ~10.5°)
  const rayleighOuter = waistR / 0.175;
  const rayleighCore = (waistR * 0.52) / 0.095;

  const { outerConeGeo, coreConeGeo } = useMemo(() => {
    return {
      outerConeGeo: createGaussianConeGeometry(waistR, rayleighOuter, 0.002, beamOuterY, 44, 34),
      coreConeGeo: createGaussianConeGeometry(
        waistR * 0.46,
        rayleighCore,
        0.0015,
        beamOuterY,
        36,
        28,
      ),
    };
  }, [beamOuterY, rayleighCore, rayleighOuter, waistR]);

  useEffect(() => {
    return () => {
      outerConeGeo.dispose();
      coreConeGeo.dispose();
    };
  }, [coreConeGeo, outerConeGeo]);

  const positionWavefronts = (t: number) => {
    const animateSet = (grp: THREE.Group | null, sign: number) => {
      if (!grp) return;
      grp.children.forEach((child, idx) => {
        const phase = (t * 0.42 + idx / 4 + 0.12) % 1;
        // Converge from outer aperture -> sample waist
        const y = beamOuterY * (1 - phase);
        const w = waistR * Math.sqrt(1 + (y / rayleighOuter) * (y / rayleighOuter));
        child.position.y = sign * y;
        child.scale.set(w, w, 1);
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(phase * Math.PI) * (isPaper ? 0.42 : 0.58);
      });
    };
    animateSet(pulseGroupTop.current, 1);
    animateSet(pulseGroupBot.current, -1);
  };

  // Position wavefront rings cleanly on mount / geometry change (zero idle spin!)
  useEffect(() => {
    if (!laserOn) return;
    positionWavefronts(0);
  });

  // Update wavefront rings only on active frames (never calls invalidate() when idle)
  useFrame(({ clock }) => {
    if (!laserOn) return;
    const { simRunning, autoRotate } = useDacStore.getState();
    positionWavefronts(simRunning || autoRotate ? clock.getElapsedTime() : 0);
  });

  // —— Synchrotron 30 keV XRD Physics & Cones ——
  const detectorY = DIM.detectorY + exp.detectorY;
  const xrdState = useMemo(() => computeXrdState(pressureGPa, 30.0), [pressureGPa]);

  const xrdConeGeos = useMemo(() => {
    if (!xrdOn) return [];
    return xrdState.rings.map((ring) => ({
      ring,
      geo: createDebyeConeGeometry(ring.twoThetaRad, detectorY, 72),
    }));
  }, [detectorY, xrdOn, xrdState]);

  useEffect(() => {
    return () => {
      xrdConeGeos.forEach((item) => item.geo.dispose());
    };
  }, [xrdConeGeos]);

  // Live 2D Area Detector CanvasTexture showing pressure-shifting Debye-Scherrer rings!
  const detectorBundle = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas, tex };
  }, []);

  useEffect(() => {
    if (!xrdOn) return;
    const dist = Math.abs(detectorY);
    const ringsNorm = xrdState.rings.map((r) => ({
      rNorm: (dist * Math.tan(r.twoThetaRad)) / DIM.detectorOuterR,
      relI: r.relativeIntensity,
      hkl: r.hkl,
      twoThetaDeg: r.twoThetaDeg,
    }));
    drawDetectorCanvas(detectorBundle.canvas, ringsNorm, isPaper);
    detectorBundle.tex.needsUpdate = true;
  }, [detectorBundle, detectorY, isPaper, xrdOn, xrdState]);

  useEffect(() => {
    return () => {
      detectorBundle.tex.dispose();
    };
  }, [detectorBundle]);

  // Laser colors carefully calibrated for crisp visibility on BOTH Paper White and Dark!
  const laserOuterColor = isPaper ? '#dc2626' : '#ef4444';
  const laserCoreColor = glowStrength > 0.35 ? bbHex : isPaper ? '#f97316' : '#fb923c';
  const beamBlending = isPaper ? THREE.NormalBlending : THREE.AdditiveBlending;

  return (
    <group name="dac-optical-and-xrd-beams">
      {/* 1. Double-Sided 1064 nm Yb:YAG Converging Gaussian Laser Heating */}
      {laserOn && (
        <InteractiveGroup partId="laser-beams">
          {/* Upper Converging Laser Cone (+Y -> sample) */}
          <mesh geometry={outerConeGeo} renderOrder={8}>
            <meshBasicMaterial
              color={laserHi.isSelected ? '#f59e0b' : laserOuterColor}
              transparent
              opacity={isPaper ? 0.24 : 0.28}
              side={THREE.DoubleSide}
              blending={beamBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={coreConeGeo} renderOrder={9}>
            <meshBasicMaterial
              color={laserCoreColor}
              transparent
              opacity={isPaper ? 0.56 : 0.68}
              side={THREE.DoubleSide}
              blending={beamBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* Lower Converging Laser Cone (-Y -> sample) */}
          <mesh geometry={outerConeGeo} rotation={[Math.PI, 0, 0]} renderOrder={8}>
            <meshBasicMaterial
              color={laserHi.isSelected ? '#f59e0b' : laserOuterColor}
              transparent
              opacity={isPaper ? 0.24 : 0.28}
              side={THREE.DoubleSide}
              blending={beamBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={coreConeGeo} rotation={[Math.PI, 0, 0]} renderOrder={9}>
            <meshBasicMaterial
              color={laserCoreColor}
              transparent
              opacity={isPaper ? 0.56 : 0.68}
              side={THREE.DoubleSide}
              blending={beamBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* Animated Optical Wavefront Rings (Upper & Lower) */}
          <group ref={pulseGroupTop}>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} rotation={[Math.PI / 2, 0, 0]} renderOrder={10}>
                <ringGeometry args={[0.88, 1.0, 32]} />
                <meshBasicMaterial
                  color={laserCoreColor}
                  transparent
                  opacity={0.45}
                  side={THREE.DoubleSide}
                  blending={beamBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
          <group ref={pulseGroupBot}>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} rotation={[Math.PI / 2, 0, 0]} renderOrder={10}>
                <ringGeometry args={[0.88, 1.0, 32]} />
                <meshBasicMaterial
                  color={laserCoreColor}
                  transparent
                  opacity={0.45}
                  side={THREE.DoubleSide}
                  blending={beamBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        </InteractiveGroup>
      )}

      {/* 2. Synchrotron 30 keV XRD Micro-Beam + 3 Nested Debye-Scherrer Cones + 2D Area Detector */}
      {xrdOn && (
        <InteractiveGroup partId="xrd-cones">
          {/* Incident Monochromatic 30 keV X-ray Micro-Beam (+Y down to sample) */}
          <mesh position={[0, (2.55 + exp.pistonY * 0.4) * 0.5, 0]} renderOrder={9}>
            <cylinderGeometry args={[0.011, 0.004, 2.55 + exp.pistonY * 0.4, 20]} />
            <meshBasicMaterial
              color={isPaper ? '#0284c7' : '#38bdf8'}
              transparent
              opacity={0.85}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          {/* Incident X-ray Soft Collimation Halo */}
          <mesh position={[0, (2.55 + exp.pistonY * 0.4) * 0.5, 0]} renderOrder={8}>
            <cylinderGeometry args={[0.028, 0.012, 2.55 + exp.pistonY * 0.4, 20]} />
            <meshBasicMaterial
              color={isPaper ? '#0ea5e9' : '#7dd3fc'}
              transparent
              opacity={isPaper ? 0.24 : 0.3}
              blending={beamBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* Direct Transmitted Beam to Beamstop */}
          <mesh position={[0, detectorY * 0.5, 0]} renderOrder={8}>
            <cylinderGeometry args={[0.004, 0.008, Math.abs(detectorY), 16]} />
            <meshBasicMaterial
              color={isPaper ? '#0369a1' : '#38bdf8'}
              transparent
              opacity={0.42}
              depthWrite={false}
            />
          </mesh>

          {/* 3 Nested Debye-Scherrer Diffraction Cones (111), (200), (220) */}
          {xrdConeGeos.map(({ ring, geo }) => (
            <mesh key={ring.hkl} geometry={geo} renderOrder={7}>
              <meshBasicMaterial
                color={xrdHi.isSelected ? '#0ea5e9' : ring.color}
                transparent
                opacity={
                  (isPaper ? 0.14 : 0.18) + ring.relativeIntensity * (isPaper ? 0.1 : 0.14)
                }
                side={THREE.DoubleSide}
                blending={beamBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}

          {/* Downstream 2D Area Detector Plate (Pilatus / Mar345 style) */}
          <group position={[0, detectorY, 0]}>
            {/* Detector active area displaying live Debye-Scherrer powder diffraction rings */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={6}>
              <circleGeometry args={[DIM.detectorOuterR, 72]} />
              <meshBasicMaterial
                map={detectorBundle.tex}
                transparent
                opacity={0.95}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            {/* Precision anodized detector bezel housing ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[DIM.detectorOuterR, 0.032, 16, 72]} />
              <meshStandardMaterial
                color={isPaper ? '#475569' : '#334155'}
                metalness={0.8}
                roughness={0.3}
              />
            </mesh>
          </group>
        </InteractiveGroup>
      )}
    </group>
  );
}
