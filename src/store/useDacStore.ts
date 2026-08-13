import { create } from 'zustand';
import type {
  CellType,
  DriveMode,
  MediumType,
  PartId,
  PhaseState,
} from '../types/parts';

export type LayerVisibility = Record<PartId, boolean>;
export type ViewMode = 'procedural' | 'cad';

export interface DacState {
  explosion: number;
  cutaway: boolean;
  viewMode: ViewMode;
  cellType: CellType;
  pressureGPa: number;
  temperatureK: number;
  phaseState: PhaseState;
  driveMode: DriveMode;
  medium: MediumType;
  simRunning: boolean;
  simProgress: number;
  laserOn: boolean;
  showRubySpectrum: boolean;
  hoveredPart: PartId | null;
  selectedPart: PartId | null;
  focusPart: PartId | null;
  isMobile: boolean;
  particleBudget: number;
  layerVisible: LayerVisibility;

  setExplosion: (v: number) => void;
  setCutaway: (v: boolean) => void;
  setViewMode: (m: ViewMode) => void;
  setCellType: (t: CellType) => void;
  setDriveMode: (m: DriveMode) => void;
  setMedium: (m: MediumType) => void;
  setLaserOn: (v: boolean) => void;
  setShowRubySpectrum: (v: boolean) => void;
  setHoveredPart: (id: PartId | null) => void;
  setSelectedPart: (id: PartId | null) => void;
  setFocusPart: (id: PartId | null) => void;
  setIsMobile: (v: boolean) => void;
  setLayerVisible: (id: PartId, v: boolean) => void;
  showAllLayers: () => void;
  startCompression: () => void;
  stopSimulation: () => void;
  tickSimulation: (dt: number) => void;
  resetSimulation: () => void;
}

export function easeOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

export function layerExplosion(explosion: number, layer: number): number {
  const start = layer * 0.1;
  const local = (explosion - start) / Math.max(0.2, 1 - start * 0.35);
  return easeOutCubic(Math.min(1, Math.max(0, local)));
}

function derivePhase(
  p: number,
  tK: number,
  running: boolean,
  laser: boolean,
): PhaseState {
  if (laser && tK >= 1500) return 'LaserHot';
  if (p >= 100) return 'Megabar';
  if (running && p > 5) return 'Compressing';
  return 'Ambient';
}

/** Core + screw drive (no heavy barrel shell). */
const ALL_VISIBLE: LayerVisibility = {
  'cylinder-body': false,
  piston: false,
  seats: true,
  diamonds: true,
  gasket: true,
  'sample-chamber': true,
  'drive-screws': true,
};

const TARGET_GPA = 120;
const TARGET_K = 2500;
const AMBIENT_K = 300;

export const useDacStore = create<DacState>((set, get) => ({
  explosion: 0.15,
  cutaway: true,
  viewMode: 'procedural',
  cellType: 'symmetric',
  pressureGPa: 0,
  temperatureK: AMBIENT_K,
  phaseState: 'Ambient',
  driveMode: 'screw',
  medium: 'He',
  simRunning: false,
  simProgress: 0,
  laserOn: false,
  showRubySpectrum: true,
  hoveredPart: null,
  selectedPart: null,
  focusPart: null,
  isMobile: false,
  particleBudget: 1,
  layerVisible: { ...ALL_VISIBLE },

  setExplosion: (v) => set({ explosion: Math.min(1, Math.max(0, v)) }),
  setCutaway: (_v: boolean) => {
    /* cutaway unused in core-only view */
  },
  setViewMode: (m) => set({ viewMode: m }),
  setCellType: (t) => set({ cellType: t }),
  setDriveMode: (m) => set({ driveMode: m }),
  setMedium: (m) => set({ medium: m }),
  setLaserOn: (v) => {
    const { pressureGPa, temperatureK, simRunning } = get();
    const tK = v ? Math.max(temperatureK, 800) : Math.min(temperatureK, 400);
    set({
      laserOn: v,
      temperatureK: tK,
      phaseState: derivePhase(pressureGPa, tK, simRunning, v),
    });
  },
  setShowRubySpectrum: (v) => set({ showRubySpectrum: v }),
  setHoveredPart: (id) => set({ hoveredPart: id }),
  setSelectedPart: (id) => set({ selectedPart: id }),
  setFocusPart: (id) => set({ focusPart: id }),
  setIsMobile: (v) =>
    set({
      isMobile: v,
      particleBudget: v ? 0.35 : 1,
    }),
  setLayerVisible: (id, v) =>
    set((s) => ({ layerVisible: { ...s.layerVisible, [id]: v } })),
  showAllLayers: () => set({ layerVisible: { ...ALL_VISIBLE } }),

  startCompression: () => {
    if (get().simRunning) return;
    set({
      simRunning: true,
      simProgress: 0,
      pressureGPa: 0.5,
      temperatureK: AMBIENT_K,
      phaseState: 'Ambient',
    });
  },

  stopSimulation: () => set({ simRunning: false }),

  tickSimulation: (dt) => {
    const { simRunning, simProgress, laserOn } = get();
    if (!simRunning) return;

    const next = Math.min(1, simProgress + dt / 14);
    const pressureGPa = TARGET_GPA * easeOutCubic(next);
    let temperatureK = AMBIENT_K;
    if (laserOn) {
      temperatureK =
        AMBIENT_K +
        (TARGET_K - AMBIENT_K) * easeOutCubic(Math.max(0, (next - 0.2) / 0.8));
    } else {
      temperatureK = AMBIENT_K + 80 * easeOutCubic(next);
    }
    const phaseState = derivePhase(pressureGPa, temperatureK, true, laserOn);

    set({
      simProgress: next,
      pressureGPa,
      temperatureK,
      phaseState,
      simRunning: next < 1,
    });
  },

  resetSimulation: () =>
    set({
      simRunning: false,
      simProgress: 0,
      pressureGPa: 0,
      temperatureK: AMBIENT_K,
      phaseState: 'Ambient',
      laserOn: false,
    }),
}));
