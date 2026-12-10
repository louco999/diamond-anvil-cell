import { create } from 'zustand';
import type {
  CameraPresetId,
  CameraProjection,
  CuletType,
  CutawayMode,
  LangMode,
  MediumType,
  PartId,
  RubyScaleId,
  SeatType,
  ThemeMode,
  ViewMode,
} from '../types/dac';
import { CAMERA_PRESETS } from '../geometry/dimensions';

export type LayerVisibility = Record<PartId, boolean>;

const DEFAULT_VISIBLE: LayerVisibility = {
  'cell-body': true,
  piston: true,
  'drive-screws': true,
  belleville: true,
  'wc-seats': true,
  diamonds: true,
  gasket: true,
  'sample-chamber': true,
  ruby: true,
  'laser-beams': true,
  'xrd-cones': true,
};

export interface DacStudioState {
  // Visual Studio Preferences
  theme: ThemeMode;
  lang: LangMode;
  cleanMode: boolean;
  viewMode: ViewMode;

  // Mechanical & Apparatus Configuration
  cutaway: CutawayMode;
  explosion: number;
  seatType: SeatType;
  culetType: CuletType;
  medium: MediumType;
  rubyScale: RubyScaleId;

  // Thermodynamic & Beam State
  pressureGPa: number;
  temperatureK: number;
  laserOn: boolean;
  xrdOn: boolean;
  simRunning: boolean;
  simProgress: number;

  // Camera & Overlays
  cameraPreset: CameraPresetId;
  cameraProjection: CameraProjection;
  cameraTrigger: number;
  showCallouts: boolean;
  showScaleBar: boolean;
  autoRotate: boolean;
  exportModalOpen: boolean;

  // Selection & Layers
  hoveredPart: PartId | null;
  selectedPart: PartId | null;
  layerVisible: LayerVisibility;

  // Actions
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (l: LangMode) => void;
  toggleLang: () => void;
  setCleanMode: (v: boolean) => void;
  toggleCleanMode: () => void;
  setViewMode: (m: ViewMode) => void;

  setCutaway: (c: CutawayMode) => void;
  setExplosion: (v: number) => void;
  setSeatType: (s: SeatType) => void;
  setCuletType: (c: CuletType) => void;
  setMedium: (m: MediumType) => void;
  setRubyScale: (s: RubyScaleId) => void;

  setPressureGPa: (p: number) => void;
  setTemperatureK: (t: number) => void;
  setLaserOn: (v: boolean) => void;
  setXrdOn: (v: boolean) => void;

  applyCameraPreset: (preset: CameraPresetId) => void;
  setCameraProjection: (proj: CameraProjection) => void;
  toggleCameraProjection: () => void;
  setShowCallouts: (v: boolean) => void;
  setShowScaleBar: (v: boolean) => void;
  setAutoRotate: (v: boolean) => void;
  setExportModalOpen: (v: boolean) => void;

  setHoveredPart: (id: PartId | null) => void;
  setSelectedPart: (id: PartId | null) => void;
  setLayerVisible: (id: PartId, v: boolean) => void;
  showAllLayers: () => void;

  startRunPT: () => void;
  stopRunPT: () => void;
  tickSimulation: (dt: number) => void;
  resetAll: () => void;
}

function easeInOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export const useDacStore = create<DacStudioState>((set, get) => ({
  theme: 'paper',
  lang: 'bilingual',
  cleanMode: false,
  viewMode: 'studio',

  cutaway: 'quarter',
  explosion: 0,
  seatType: 'boehler-almax',
  culetType: '150-300-bevel',
  medium: 'He',
  rubyScale: 'ruby2020',

  pressureGPa: 42,
  temperatureK: 1950,
  laserOn: true,
  xrdOn: false,
  simRunning: false,
  simProgress: 0,

  cameraPreset: 'cutaway-34',
  cameraProjection: 'perspective',
  cameraTrigger: 0,
  showCallouts: true,
  showScaleBar: true,
  autoRotate: false,
  exportModalOpen: false,

  hoveredPart: null,
  selectedPart: null,
  layerVisible: { ...DEFAULT_VISIBLE },

  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((s) => ({ theme: s.theme === 'paper' ? 'dark' : 'paper' })),
  setLang: (lang) => set({ lang }),
  toggleLang: () => set((s) => ({ lang: s.lang === 'bilingual' ? 'en' : 'bilingual' })),
  setCleanMode: (cleanMode) => set({ cleanMode }),
  toggleCleanMode: () => set((s) => ({ cleanMode: !s.cleanMode })),
  setViewMode: (viewMode) => set({ viewMode }),

  setCutaway: (cutaway) => set({ cutaway }),
  setExplosion: (v) => set({ explosion: Math.min(1, Math.max(0, v)) }),
  setSeatType: (seatType) => set({ seatType }),
  setCuletType: (culetType) => set({ culetType }),
  setMedium: (medium) => set({ medium }),
  setRubyScale: (rubyScale) => set({ rubyScale }),

  setPressureGPa: (p) =>
    set({
      pressureGPa: Math.min(200, Math.max(0, p)),
      simRunning: false,
    }),
  setTemperatureK: (t) => {
    const clamped = Math.min(4000, Math.max(300, t));
    set({
      temperatureK: clamped,
      laserOn: clamped > 360 ? true : get().laserOn,
      simRunning: false,
    });
  },
  setLaserOn: (laserOn) =>
    set((s) => ({
      laserOn,
      temperatureK: laserOn ? Math.max(s.temperatureK, 1650) : 300,
    })),
  setXrdOn: (xrdOn) => set({ xrdOn }),

  applyCameraPreset: (presetId) => {
    const cfg = CAMERA_PRESETS[presetId];
    set((s) => ({
      cameraPreset: presetId,
      cameraTrigger: s.cameraTrigger + 1,
      cutaway: cfg.recommendedCutaway ?? s.cutaway,
      explosion: cfg.recommendedExplosion ?? s.explosion,
      cameraProjection: cfg.recommendedProjection ?? s.cameraProjection,
      viewMode: 'studio',
    }));
  },
  setCameraProjection: (cameraProjection) => set({ cameraProjection }),
  toggleCameraProjection: () =>
    set((s) => ({
      cameraProjection: s.cameraProjection === 'perspective' ? 'orthographic' : 'perspective',
    })),
  setShowCallouts: (showCallouts) => set({ showCallouts }),
  setShowScaleBar: (showScaleBar) => set({ showScaleBar }),
  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),

  setHoveredPart: (hoveredPart) => set({ hoveredPart }),
  setSelectedPart: (selectedPart) => set({ selectedPart }),
  setLayerVisible: (id, v) =>
    set((s) => ({ layerVisible: { ...s.layerVisible, [id]: v } })),
  showAllLayers: () => set({ layerVisible: { ...DEFAULT_VISIBLE } }),

  startRunPT: () => {
    set({
      simRunning: true,
      simProgress: 0,
      pressureGPa: 0.5,
      temperatureK: 300,
      laserOn: true,
    });
  },
  stopRunPT: () => set({ simRunning: false }),

  tickSimulation: (dt) => {
    const { simRunning, simProgress } = get();
    if (!simRunning) return;

    // 14-second automated P-T run:
    // 0.0 -> 0.55: ramp pressure 0 -> 165 GPa smoothly
    // 0.35 -> 0.88: double-sided laser heating ramps 300 K -> 3400 K
    // 0.88 -> 1.00: hold & settle at megabar high-T peak
    const next = Math.min(1, simProgress + dt / 14);
    const pPhase = Math.min(1, next / 0.65);
    const tPhase = Math.min(1, Math.max(0, (next - 0.32) / 0.58));

    const pressureGPa = 165 * easeInOutCubic(pPhase);
    const temperatureK = 300 + 3100 * easeInOutCubic(tPhase);

    set({
      simProgress: next,
      pressureGPa,
      temperatureK,
      laserOn: true,
      simRunning: next < 1,
    });
  },

  resetAll: () =>
    set((s) => ({
      simRunning: false,
      simProgress: 0,
      pressureGPa: 42,
      temperatureK: 1950,
      laserOn: true,
      xrdOn: false,
      cutaway: 'quarter',
      explosion: 0,
      seatType: 'boehler-almax',
      culetType: '150-300-bevel',
      medium: 'He',
      rubyScale: 'ruby2020',
      cameraPreset: 'cutaway-34',
      cameraProjection: 'perspective',
      cameraTrigger: s.cameraTrigger + 1,
      selectedPart: null,
      layerVisible: { ...DEFAULT_VISIBLE },
    })),
}));
