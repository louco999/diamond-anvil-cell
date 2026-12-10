import * as THREE from 'three';
import type { ThemeMode } from '../types/dac';

export interface ProceduralPbrSet {
  steelRoughness: THREE.CanvasTexture;
  steelBump: THREE.CanvasTexture;
  sectionHatchBump: THREE.CanvasTexture;
  wcRoughness: THREE.CanvasTexture;
  wcBump: THREE.CanvasTexture;
  rheniumRoughness: THREE.CanvasTexture;
  knurlBump: THREE.CanvasTexture;
  hotspotMap: THREE.CanvasTexture;
}

let cachedPbr: ProceduralPbrSet | null = null;
const pmremCache = new WeakMap<
  THREE.WebGLRenderer,
  Partial<Record<ThemeMode, THREE.Texture>>
>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for procedural PBR map');
  }
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Seeded deterministic PRNG for zero-flicker procedural surface grain */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates compact 256×256 procedural CanvasTexture PBR maps once and caches them.
 * Zero external image/HDR downloads and instantaneous startup on integrated GPUs.
 */
export function getProceduralPbrSet(): ProceduralPbrSet {
  if (cachedPbr) return cachedPbr;

  const rng = mulberry32(421337);

  // 1. Lathe-turned brushed Vascomax C300 stainless/maraging steel (256×256 fast init)
  const [stRCanvas, stRCtx] = makeCanvas(256, 256);
  const [stBCanvas, stBCtx] = makeCanvas(256, 256);
  stRCtx.fillStyle = '#4a4a4a';
  stRCtx.fillRect(0, 0, 256, 256);
  stBCtx.fillStyle = '#808080';
  stBCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const rVal = Math.round(56 + (rng() - 0.5) * 34 + Math.sin(y * 0.9) * 8);
    const bVal = Math.round(128 + (rng() - 0.5) * 44 + Math.sin(y * 1.4) * 14);
    stRCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    stRCtx.fillRect(0, y, 256, 1);
    stBCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    stBCtx.fillRect(0, y, 256, 1);

    if (rng() > 0.6) {
      const sx = rng() * 256;
      const sw = 24 + rng() * 110;
      const delta = rng() > 0.5 ? 18 : -16;
      const v = Math.min(255, Math.max(20, rVal + delta));
      stRCtx.fillStyle = `rgba(${v},${v},${v},0.45)`;
      stRCtx.fillRect(sx, y, sw, 1);
    }
  }

  // 2. Machined cross-section face satin micro-hatch (for solid cutaway caps)
  const [secCanvas, secCtx] = makeCanvas(256, 256);
  secCtx.fillStyle = '#808080';
  secCtx.fillRect(0, 0, 256, 256);
  secCtx.strokeStyle = 'rgba(168,168,168,0.55)';
  secCtx.lineWidth = 1.25;
  for (let i = -256; i < 512; i += 8) {
    secCtx.beginPath();
    secCtx.moveTo(i, 0);
    secCtx.lineTo(i + 256, 256);
    secCtx.stroke();
  }
  secCtx.strokeStyle = 'rgba(92,92,92,0.45)';
  for (let i = -256; i < 512; i += 8) {
    secCtx.beginPath();
    secCtx.moveTo(i + 2, 0);
    secCtx.lineTo(i + 258, 256);
    secCtx.stroke();
  }

  // 3. Sintered Tungsten Carbide (WC-Co) fine isotropic micro-grain (256×256)
  const [wcRCanvas, wcRCtx] = makeCanvas(256, 256);
  const [wcBCanvas, wcBCtx] = makeCanvas(256, 256);
  const wcRImg = wcRCtx.createImageData(256, 256);
  const wcBImg = wcBCtx.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const n1 = rng();
    const n2 = rng();
    const rough = Math.round(78 + (n1 - 0.5) * 42);
    const bump = Math.round(128 + (n2 - 0.5) * 68);
    const idx = i * 4;
    wcRImg.data[idx] = rough;
    wcRImg.data[idx + 1] = rough;
    wcRImg.data[idx + 2] = rough;
    wcRImg.data[idx + 3] = 255;

    wcBImg.data[idx] = bump;
    wcBImg.data[idx + 1] = bump;
    wcBImg.data[idx + 2] = bump;
    wcBImg.data[idx + 3] = 255;
  }
  wcRCtx.putImageData(wcRImg, 0, 0);
  wcBCtx.putImageData(wcBImg, 0, 0);

  // 4. Rolled/machined Rhenium (Re) foil satin sheen (256×256)
  const [reCanvas, reCtx] = makeCanvas(256, 256);
  reCtx.fillStyle = '#5c5c5c';
  reCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = Math.round(76 + (rng() - 0.5) * 28);
    reCtx.fillStyle = `rgb(${v},${v},${v})`;
    reCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 700; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const v = Math.round(62 + rng() * 48);
    reCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    reCtx.fillRect(x, y, 3, 2);
  }

  // 5. Diamond-knurled socket head cap screw bump map (256×128)
  const [knCanvas, knCtx] = makeCanvas(256, 128);
  knCtx.fillStyle = '#555555';
  knCtx.fillRect(0, 0, 256, 128);
  knCtx.strokeStyle = '#efefef';
  knCtx.lineWidth = 2.6;
  const step = 12;
  for (let x = -128; x < 384; x += step) {
    knCtx.beginPath();
    knCtx.moveTo(x, 0);
    knCtx.lineTo(x + 128, 128);
    knCtx.stroke();

    knCtx.beginPath();
    knCtx.moveTo(x + 128, 0);
    knCtx.lineTo(x, 128);
    knCtx.stroke();
  }

  // 6. Gaussian radial laser blackbody hotspot map (256×256)
  const [hsCanvas, hsCtx] = makeCanvas(256, 256);
  const grad = hsCtx.createRadialGradient(128, 128, 4, 128, 128, 124);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.24, 'rgba(255,245,220,0.92)');
  grad.addColorStop(0.52, 'rgba(255,180,90,0.45)');
  grad.addColorStop(0.8, 'rgba(220,60,20,0.12)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  hsCtx.fillStyle = grad;
  hsCtx.fillRect(0, 0, 256, 256);

  const hotspotMap = new THREE.CanvasTexture(hsCanvas);
  hotspotMap.colorSpace = THREE.SRGBColorSpace;
  hotspotMap.needsUpdate = true;

  cachedPbr = {
    steelRoughness: finalizeTexture(stRCanvas, 1.5, 1.5),
    steelBump: finalizeTexture(stBCanvas, 1.5, 1.5),
    sectionHatchBump: finalizeTexture(secCanvas, 4.0, 4.0),
    wcRoughness: finalizeTexture(wcRCanvas, 3.0, 3.0),
    wcBump: finalizeTexture(wcBCanvas, 3.0, 3.0),
    rheniumRoughness: finalizeTexture(reCanvas, 2.5, 2.5),
    knurlBump: finalizeTexture(knCanvas, 2.0, 1.0),
    hotspotMap,
  };

  return cachedPbr;
}

/**
 * Builds a KeyShot / Blender-Cycles style Procedural HDR Studio Softbox PMREM Environment.
 * Completely self-contained (ZERO external HDR downloads).
 *
 * Paper mode uses a deeper neutral studio charcoal cyclorama (#475569) contrasted against
 * crisp high-luminance white softbox strips so brushed steel & diamonds gleam with metallic
 * punch on pure #ffffff paper and never wash out flat white.
 */
export function createStudioPMREM(
  renderer: THREE.WebGLRenderer,
  theme: ThemeMode,
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const isPaper = theme === 'paper';

  // Studio environment background & dome (neutral charcoal in Paper mode for rich metallic contrast!)
  const baseBgHex = isPaper ? '#475569' : '#0b1120';
  envScene.background = new THREE.Color(baseBgHex);

  const domeGeo = new THREE.SphereGeometry(28, 28, 18);
  const domeMat = new THREE.MeshBasicMaterial({
    color: baseBgHex,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    color: THREE.ColorRepresentation,
    intensity: number,
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(color).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Overhead hero softbox (KeyShot top diffused studio canopy)
  addPanel(14, 10, [0, 14, 1], [0, 0, 0], '#ffffff', isPaper ? 2.4 : 2.8);

  // Main warm-white key light strip (front-right 45°)
  addPanel(7, 12, [12, 5.5, 9], [0, 0, 0], '#fff8ef', isPaper ? 2.9 : 3.4);

  // Cool sky-blue rim strip (back-left) for crystalline diamond & chamfer separation
  addPanel(8, 13, [-12, 4.5, -8], [0, 0, 0], '#bae6fd', isPaper ? 2.5 : 3.1);

  // Crisp cyan-white side accent strip (left)
  addPanel(4.5, 10, [-13, 1.5, 6], [0, 0, 0], '#e0f2fe', isPaper ? 1.85 : 2.3);

  // Narrow high-intensity specular kicker strips (razor-sharp metallic & gem highlights!)
  addPanel(2.0, 11, [8, 9, -9], [0, 0, 0], '#ffffff', isPaper ? 4.1 : 4.6);
  addPanel(1.6, 8.5, [-7, 8, 10], [0, 0, 0], '#f0f9ff', isPaper ? 3.5 : 4.0);

  // Deliberate dark negative-fill cards for crisp dark-band lathe reflections
  addPanel(11, 10, [11, -3.5, -5], [0, 0, 0], isPaper ? '#1e293b' : '#05080f', 1.0);
  addPanel(11, 10, [-11, -3.5, 3], [0, 0, 0], isPaper ? '#1e293b' : '#060a14', 1.0);
  addPanel(20, 20, [0, -13, 0], [0, 0, 0], isPaper ? '#334155' : '#080d18', 1.0);

  const ringGeo = new THREE.CylinderGeometry(20, 20, 3.6, 28, 1, true);
  const ringMat = new THREE.MeshBasicMaterial({
    color: isPaper ? '#1e293b' : '#070b14',
    side: THREE.BackSide,
  });
  const horizonBand = new THREE.Mesh(ringGeo, ringMat);
  horizonBand.position.y = -1.6;
  envScene.add(horizonBand);

  const rt = pmrem.fromScene(envScene, 0.032);
  const envTex = rt.texture;

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
  pmrem.dispose();

  return envTex;
}

/**
 * Returns a cached PMREM environment per (WebGLRenderer, ThemeMode) so toggling Paper <-> Dark
 * is instantaneous with zero shader stall or texture churn.
 */
export function getCachedStudioPMREM(
  renderer: THREE.WebGLRenderer,
  theme: ThemeMode,
): THREE.Texture {
  let entry = pmremCache.get(renderer);
  if (!entry) {
    entry = {};
    pmremCache.set(renderer, entry);
  }
  if (!entry[theme]) {
    entry[theme] = createStudioPMREM(renderer, theme);
  }
  return entry[theme]!;
}
