import * as THREE from 'three'
import type { PhaseState } from '../types/parts'

export const COLORS = {
  seat: '#161a20',
  seatFace: '#2a3038',
  diamond: '#f2fbff',
  diamondDeep: '#8ec5e8',
  gasket: '#6a5a4a',
  gasketRe: '#8a7460',
  sample: '#5a6578',
  ruby: '#e11d48',
  highlight: '#38bdf8',
  stress: '#fbbf24',
  hot: '#ff5522',
  steel: '#9aa3ad',
  steelBright: '#d0d6dc',
} as const

/** Brushed / hardened steel for force plates & screws */
export function steelMaterial(opts?: {
  color?: string
  metalness?: number
  roughness?: number
  side?: THREE.Side
}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: opts?.color ?? COLORS.steel,
    metalness: opts?.metalness ?? 0.92,
    roughness: opts?.roughness ?? 0.28,
    envMapIntensity: 1.35,
    side: opts?.side ?? THREE.FrontSide,
  })
}

export function seatMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: COLORS.seat,
    metalness: 0.55,
    roughness: 0.38,
    envMapIntensity: 1.1,
  })
}

export function gasketMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: COLORS.gasketRe,
    metalness: 0.72,
    roughness: 0.32,
    envMapIntensity: 1.0,
  })
}

export function rubyMaterial(emissive = 0.55): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: COLORS.ruby,
    metalness: 0.15,
    roughness: 0.18,
    emissive: COLORS.ruby,
    emissiveIntensity: emissive,
    toneMapped: false,
  })
}

export function sampleColor(
  phase: PhaseState,
  pressureGPa: number,
  temperatureK: number,
): THREE.Color {
  const c = new THREE.Color(COLORS.sample)
  const pNorm = Math.min(1, pressureGPa / 120)
  const tNorm = Math.min(1, Math.max(0, (temperatureK - 300) / 2200))

  if (phase === 'LaserHot') {
    c.setRGB(1.0, 0.35 + 0.3 * (1 - tNorm), 0.08)
    return c
  }
  if (phase === 'Megabar') {
    c.setRGB(0.35 + pNorm * 0.2, 0.55, 0.85)
    return c
  }
  c.setRGB(0.3 + pNorm * 0.25, 0.35 + pNorm * 0.1, 0.45 + pNorm * 0.4)
  if (tNorm > 0.2) c.lerp(new THREE.Color(COLORS.hot), tNorm * 0.45)
  return c
}

export function emissiveFromHeat(temperatureK: number, laserOn: boolean): number {
  if (!laserOn) return Math.min(0.2, Math.max(0, (temperatureK - 400) / 2500))
  const tNorm = Math.min(1, Math.max(0, (temperatureK - 500) / 2200))
  // Keep heating glow gentle so the apparatus stays visible
  return Math.min(0.9, tNorm * 0.75 + 0.15)
}
