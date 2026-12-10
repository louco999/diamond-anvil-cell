import * as THREE from 'three';
import type { ExportFigureOptions, ThemeMode } from '../types/dac';
import { sceneBridge } from './sceneBridge';
import {
  computeCalloutLayout,
  drawCalloutsToCanvas,
  drawCaptionBadgeToCanvas,
  drawScaleBarToCanvas,
} from './overlayLayout';
import { useDacStore } from '../store/useDacStore';
import { CULET_SPECS, RUBY_SCALES } from '../physics/rubyScale';

/**
 * Exports a publication-grade 2× or 4× (up to 4K / 300-DPI) PNG figure directly
 * from the active WebGLRenderer + optional baked vector callouts, calibrated scale bar,
 * and P-T caption metadata.
 */
export async function exportPublicationFigure(
  options: ExportFigureOptions,
): Promise<{ width: number; height: number; filename: string }> {
  const handle = sceneBridge.getRenderer();
  if (!handle) {
    throw new Error('3D renderer is not ready yet.');
  }

  const { gl, scene, camera, getSize } = handle;
  const { width: cssW, height: cssH } = getSize();
  const state = useDacStore.getState();

  // Clamp max output dimension safely to 4096px for universal WebGL stability
  const maxEdge = 4096;
  const desiredScale = options.scale;
  const effectiveScale = Math.min(
    desiredScale,
    maxEdge / Math.max(1, cssW),
    maxEdge / Math.max(1, cssH),
  );
  const outW = Math.round(cssW * effectiveScale);
  const outH = Math.round(cssH * effectiveScale);

  // Determine annotation ink theme
  const overlayTheme: ThemeMode =
    options.background === 'paper'
      ? 'paper'
      : options.background === 'transparent'
        ? state.theme
        : state.theme;

  // Save previous renderer & scene state cleanly
  const prevPixelRatio = gl.getPixelRatio();
  const prevSize = new THREE.Vector2();
  gl.getSize(prevSize);
  const prevBg = scene.background;
  const prevClearColor = new THREE.Color();
  gl.getClearColor(prevClearColor);
  const prevClearAlpha = gl.getClearAlpha();

  const hiddenStageMeshes: THREE.Object3D[] = [];

  try {
    // Configure requested export background
    if (options.background === 'transparent') {
      scene.background = null;
      gl.setClearColor(0x000000, 0);
      // Hide studio stage floor & shadow catcher so transparent alpha stays pure
      scene.traverse((obj) => {
        if (
          obj.name === 'studio-dark-stage' ||
          obj.name === 'studio-shadow-catcher'
        ) {
          if (obj.visible) {
            obj.visible = false;
            hiddenStageMeshes.push(obj);
          }
        }
      });
    } else if (options.background === 'paper') {
      scene.background = new THREE.Color('#ffffff');
      gl.setClearColor(0xffffff, 1);
      scene.traverse((obj) => {
        if (obj.name === 'studio-dark-stage' && obj.visible) {
          obj.visible = false;
          hiddenStageMeshes.push(obj);
        }
      });
    } else {
      const bgHex = state.theme === 'paper' ? '#ffffff' : '#090d16';
      scene.background = new THREE.Color(bgHex);
      gl.setClearColor(new THREE.Color(bgHex), 1);
    }

    // Resize renderer cleanly to full high-DPI export resolution for 1 crisp frame
    gl.setPixelRatio(1);
    gl.setSize(outW, outH, false);
    gl.render(scene, camera);

    // Composite WebGL frame + vector overlays onto offscreen 2D canvas
    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D export canvas');
    }

    if (options.background === 'paper') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
    } else if (options.background === 'current') {
      ctx.fillStyle = state.theme === 'paper' ? '#ffffff' : '#090d16';
      ctx.fillRect(0, 0, outW, outH);
    }

    ctx.drawImage(gl.domElement, 0, 0, outW, outH);

    const snap = sceneBridge.getLatestOverlay();
    if (snap) {
      if (options.includeCallouts && snap.callouts.length > 0) {
        const placed = computeCalloutLayout(snap.callouts, state.lang, {
          safeLeft: 28,
          safeRight: cssW - 28,
          safeTop: options.includeCaption ? 86 : 44,
          safeBottom: cssH - 64,
        });
        drawCalloutsToCanvas(ctx, placed, effectiveScale, overlayTheme);
      }

      if (options.includeScaleBar) {
        drawScaleBarToCanvas(
          ctx,
          snap.scaleBar,
          cssW,
          cssH,
          effectiveScale,
          overlayTheme,
        );
      }
    }

    if (options.includeCaption) {
      const seatTxt =
        state.seatType === 'boehler-almax' ? 'Boehler-Almax 70°' : 'Flat WC Seat';
      const culetTxt = CULET_SPECS[state.culetType].labelEn;
      const scaleName = RUBY_SCALES[state.rubyScale].name;
      const line1 = `Symmetric LH-DAC · ${seatTxt} · ${culetTxt}`;
      const line2 = `P = ${state.pressureGPa.toFixed(1)} GPa (${scaleName}, ${state.medium}) · T = ${Math.round(state.temperatureK)} K${state.xrdOn ? ' · 30 keV XRD' : ''}`;
      drawCaptionBadgeToCanvas(ctx, line1, line2, effectiveScale, overlayTheme);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))),
        'image/png',
        1.0,
      );
    });

    const pTag = `${Math.round(state.pressureGPa)}GPa`;
    const tTag = state.laserOn ? `_${Math.round(state.temperatureK)}K` : '';
    const filename = `LH-DAC_${state.cameraPreset}_${pTag}${tTag}_${outW}x${outH}.png`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    return { width: outW, height: outH, filename };
  } finally {
    // Always restore renderer & scene immediately
    hiddenStageMeshes.forEach((obj) => {
      obj.visible = true;
    });
    scene.background = prevBg;
    gl.setClearColor(prevClearColor, prevClearAlpha);
    gl.setPixelRatio(prevPixelRatio);
    gl.setSize(prevSize.x, prevSize.y, false);
    gl.render(scene, camera);
  }
}
