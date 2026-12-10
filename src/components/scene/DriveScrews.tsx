import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useDacStore } from '../../store/useDacStore';
import {
  computeExplosionOffsets,
  DIM,
  pistonDisplacementY,
  screwAdvanceWorld,
} from '../../geometry/dimensions';
import {
  createRevolvedSolidGeometry,
  isAngleClippedByCutaway,
} from '../../geometry/revolvedSolid';
import { getProceduralPbrSet } from '../../geometry/textures';
import { InteractiveGroup, usePartHighlight } from './InteractiveGroup';

/**
 * 4 × M4 Opposing-Thread Socket-Head Drive Screws (2 RH + 2 LH)
 * + 6-Stack ()()() Belleville Conical Disc Spring Washers per bolt.
 *
 * As pressure rises (0 -> 200 GPa):
 * - Drive screws rotate and advance axially downward
 * - Belleville disc spring washers visibly compress & flatten in real time!
 */
export function DriveScrews() {
  const cutaway = useDacStore((s) => s.cutaway);
  const explosion = useDacStore((s) => s.explosion);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const culetType = useDacStore((s) => s.culetType);
  const theme = useDacStore((s) => s.theme);

  const screwHi = usePartHighlight('drive-screws');
  const bellHi = usePartHighlight('belleville');
  const pbr = useMemo(() => getProceduralPbrSet(), []);

  const exp = computeExplosionOffsets(explosion);
  const pShift = pistonDisplacementY(pressureGPa, culetType);
  const advance = screwAdvanceWorld(pressureGPa); // 0 .. 0.068 u
  const pNorm = Math.min(1, Math.max(0, pressureGPa / 200));

  // Total Belleville stack height compresses smoothly with pressure!
  // 6 washers: each uncompressed cone = 0.025 u -> total 0.150 u; compressed to 0.082 u (delta = 0.068 u = exact screw advance!)
  const washerFreeH = 0.025;
  const washerLoadedH = washerFreeH - advance / DIM.bellevilleCount;
  const washerThick = 0.0085;
  const stackBaseY = DIM.pistonTopY + pShift;
  const stackHeight = washerLoadedH * DIM.bellevilleCount;
  const screwSeatY = stackBaseY + stackHeight;

  // —— Single M4 Socket-Head Cap Screw with real 3D sawtooth thread rings! ——
  const screwShaftGeo = useMemo(() => {
    const rShaft = DIM.screwShaftR; // 0.105
    const rRoot = rShaft * 0.84;
    const rHead = DIM.screwHeadR; // 0.195
    const hHead = DIM.screwHeadH; // 0.22
    const shaftLen = 1.62; // passes from piston top cleanly down into barrel threads

    const pts: Array<[number, number]> = [
      // Bottom chamfered tip at y = -shaftLen
      [0, -shaftLen],
      [rRoot * 0.82, -shaftLen],
      [rShaft, -shaftLen + 0.04],
    ];

    // 16 crisp machined M4 thread grooves along lower threaded length
    const threadStart = -shaftLen + 0.08;
    const threadEnd = -0.58;
    const nThreads = 15;
    const pitch = (threadEnd - threadStart) / nThreads;
    for (let i = 0; i < nThreads; i++) {
      const y0 = threadStart + i * pitch;
      pts.push([rShaft, y0]);
      pts.push([rRoot, y0 + pitch * 0.45]);
      pts.push([rShaft, y0 + pitch * 0.92]);
    }

    // Smooth upper unthreaded shank up to underside of cap head (y = 0)
    pts.push([rShaft, -0.02]);
    pts.push([rHead - 0.015, 0]);
    pts.push([rHead, 0.015]);
    // Outer cap head wall (smooth bevel top)
    pts.push([rHead, hHead - 0.022]);
    pts.push([rHead - 0.022, hHead]);
    // Top rim into recessed hex socket bore
    pts.push([rHead * 0.56, hHead]);
    pts.push([rHead * 0.52, hHead - 0.11]);
    pts.push([0, hHead - 0.125]);

    return createRevolvedSolidGeometry(pts, {
      segments: 36,
      cutaway: 'none',
      creaseAngleDeg: 22,
      uvScale: 1.5,
    });
  }, []);

  // Knurled outer sleeve on cap head for authentic socket-cap texture
  const knurlCollarGeo = useMemo(() => {
    return new THREE.CylinderGeometry(
      DIM.screwHeadR + 0.002,
      DIM.screwHeadR + 0.002,
      DIM.screwHeadH - 0.045,
      32,
      1,
      true,
    );
  }, []);

  // Hexagonal Allen socket recess visual insert
  const hexRecessGeo = useMemo(() => {
    return new THREE.CylinderGeometry(DIM.screwHeadR * 0.52, DIM.screwHeadR * 0.48, 0.08, 6);
  }, []);

  // —— Single Belleville Conical Disc Spring Washer (dynamically flattens with pressure!) ——
  const bellevilleWasherGeo = useMemo(() => {
    const rIn = DIM.bellevilleInnerR;
    const rOut = DIM.bellevilleOuterR;
    // Cone rise flattens smoothly under compression
    const dishH = Math.max(0.002, washerLoadedH - washerThick);
    const pts: Array<[number, number]> = [
      [rIn, dishH],
      [rOut, 0],
      [rOut, washerThick],
      [rIn, dishH + washerThick],
    ];
    return createRevolvedSolidGeometry(pts, {
      segments: 40,
      cutaway: 'none',
      creaseAngleDeg: 30,
      uvScale: 2.0,
    });
  }, [washerLoadedH]);

  const visibleScrews = useMemo(() => {
    return DIM.screwAngles
      .map((angle, idx) => ({ angle, idx, isLeftHand: idx % 2 === 1 }))
      .filter((s) => !isAngleClippedByCutaway(s.angle, cutaway));
  }, [cutaway]);

  const isPaper = theme === 'paper';

  useEffect(() => {
    return () => {
      screwShaftGeo.dispose();
      knurlCollarGeo.dispose();
      hexRecessGeo.dispose();
    };
  }, [hexRecessGeo, knurlCollarGeo, screwShaftGeo]);

  useEffect(() => {
    return () => {
      bellevilleWasherGeo.dispose();
    };
  }, [bellevilleWasherGeo]);

  return (
    <group name="dac-drive-assembly">
      {/* 4 Opposing-Thread M4 Drive Screws */}
      <InteractiveGroup partId="drive-screws" position={[0, exp.screwsY, 0]}>
        {visibleScrews.map(({ angle, idx, isLeftHand }) => {
          const x = Math.cos(angle) * DIM.boltCircleR;
          const z = Math.sin(angle) * DIM.boltCircleR;
          const spin = (isLeftHand ? -1 : 1) * pNorm * Math.PI * 2.5;
          const screwColor = isLeftHand
            ? isPaper
              ? '#4b5563'
              : '#64748b'
            : isPaper
              ? '#64748b'
              : '#94a3b8';

          return (
            <group
              key={idx}
              position={[x, screwSeatY, z]}
              rotation={[0, spin, 0]}
            >
              <mesh geometry={screwShaftGeo} castShadow receiveShadow>
                <meshStandardMaterial
                  color={screwColor}
                  metalness={0.9}
                  roughness={0.28}
                  roughnessMap={pbr.steelRoughness}
                  envMapIntensity={1.3}
                  emissive={screwHi.emissiveColor}
                  emissiveIntensity={screwHi.emissiveIntensity}
                />
              </mesh>

              {/* Diamond-knurled socket head outer band */}
              <mesh
                geometry={knurlCollarGeo}
                position={[0, DIM.screwHeadH * 0.5, 0]}
              >
                <meshStandardMaterial
                  color={screwColor}
                  metalness={0.88}
                  roughness={0.38}
                  bumpMap={pbr.knurlBump}
                  bumpScale={0.012}
                  envMapIntensity={1.2}
                  emissive={screwHi.emissiveColor}
                  emissiveIntensity={screwHi.emissiveIntensity}
                />
              </mesh>

              {/* Dark Hex Allen Drive Cavity */}
              <mesh
                geometry={hexRecessGeo}
                position={[0, DIM.screwHeadH - 0.045, 0]}
              >
                <meshStandardMaterial
                  color="#111827"
                  metalness={0.6}
                  roughness={0.55}
                />
              </mesh>
            </group>
          );
        })}
      </InteractiveGroup>

      {/* Stacked Belleville Conical Disc Spring Washers ()()() */}
      <InteractiveGroup partId="belleville" position={[0, exp.bellevilleY, 0]}>
        {visibleScrews.map(({ angle, idx }) => {
          const x = Math.cos(angle) * DIM.boltCircleR;
          const z = Math.sin(angle) * DIM.boltCircleR;

          return (
            <group key={idx} position={[x, stackBaseY, z]}>
              {Array.from({ length: DIM.bellevilleCount }).map((_, wIdx) => {
                // Alternating opposing-pair stacking: ()()()
                const inverted = wIdx % 2 === 1;
                const yOffset = inverted
                  ? (wIdx + 1) * washerLoadedH
                  : wIdx * washerLoadedH;
                return (
                  <mesh
                    key={wIdx}
                    geometry={bellevilleWasherGeo}
                    position={[0, yOffset, 0]}
                    rotation={[inverted ? Math.PI : 0, 0, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={isPaper ? '#b87a3d' : '#d29354'}
                      metalness={0.86}
                      roughness={0.26}
                      roughnessMap={pbr.steelRoughness}
                      envMapIntensity={1.35}
                      emissive={bellHi.emissiveColor}
                      emissiveIntensity={bellHi.emissiveIntensity}
                    />
                  </mesh>
                );
              })}
            </group>
          );
        })}
      </InteractiveGroup>
    </group>
  );
}
