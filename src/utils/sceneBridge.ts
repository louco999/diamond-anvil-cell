import type * as THREE from 'three';
import type { SceneOverlaySnapshot } from '../types/dac';

type OverlayListener = (snap: SceneOverlaySnapshot) => void;

export interface ActiveRendererHandle {
  gl: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  getSize: () => { width: number; height: number };
}

class SceneBridge {
  private listeners = new Set<OverlayListener>();
  private latestSnapshot: SceneOverlaySnapshot | null = null;
  private rendererHandle: ActiveRendererHandle | null = null;

  subscribeOverlay(fn: OverlayListener): () => void {
    this.listeners.add(fn);
    if (this.latestSnapshot) {
      fn(this.latestSnapshot);
    }
    return () => {
      this.listeners.delete(fn);
    };
  }

  publishOverlay(snap: SceneOverlaySnapshot): void {
    this.latestSnapshot = snap;
    this.listeners.forEach((fn) => fn(snap));
  }

  getLatestOverlay(): SceneOverlaySnapshot | null {
    return this.latestSnapshot;
  }

  registerRenderer(handle: ActiveRendererHandle | null): void {
    this.rendererHandle = handle;
  }

  getRenderer(): ActiveRendererHandle | null {
    return this.rendererHandle;
  }
}

export const sceneBridge = new SceneBridge();
