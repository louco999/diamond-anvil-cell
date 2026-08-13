import { useDacStore } from '../store/useDacStore';
import { ExplosionSlider } from './ExplosionSlider';
import { PartCard } from './PartCard';
import { RubySpectrum } from './RubySpectrum';
import type { MediumType, PartId } from '../types/parts';
import { LAYOUT } from '../geometry/layout';

const LAYERS: { id: PartId; label: string }[] = [
  { id: 'drive-screws', label: '加压螺丝 ×4 + 力板' },
  { id: 'seats', label: '支承座 ×2' },
  { id: 'diamonds', label: '金刚石砧 ×2（对顶）' },
  { id: 'gasket', label: '金属垫片（≈culet 大小）' },
  { id: 'sample-chamber', label: '样品腔（垫片孔）' },
];

const WALKER_URL = import.meta.env.VITE_WALKER_URL ?? 'http://127.0.0.1:5173/';
const HUB_URL = import.meta.env.VITE_HUB_URL ?? 'http://127.0.0.1:5180/';

function Gauge({
  label,
  value,
  unit,
  max,
  accent,
  digits = 1,
}: {
  label: string;
  value: number;
  unit: string;
  max: number;
  accent: string;
  digits?: number;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="gauge">
      <div className="gauge-head">
        <span className="gauge-label">{label}</span>
        <span className="gauge-value" style={{ color: accent }}>
          {value.toFixed(digits)}
          <small>{unit}</small>
        </span>
      </div>
      <div className="gauge-track">
        <div className="gauge-fill" style={{ width: `${pct}%`, background: accent }} />
      </div>
    </div>
  );
}

function phaseClass(phase: string): string {
  if (phase === 'Megabar') return 'phase megabar';
  if (phase === 'LaserHot') return 'phase laser';
  if (phase === 'Compressing') return 'phase transitioning';
  return 'phase stable';
}

function phaseLabel(phase: string): string {
  if (phase === 'Megabar') return 'Megabar regime';
  if (phase === 'LaserHot') return 'Laser heating';
  if (phase === 'Compressing') return 'Compressing…';
  return 'Ambient';
}

export function Dashboard() {
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const temperatureK = useDacStore((s) => s.temperatureK);
  const phaseState = useDacStore((s) => s.phaseState);
  const medium = useDacStore((s) => s.medium);
  const setMedium = useDacStore((s) => s.setMedium);
  const laserOn = useDacStore((s) => s.laserOn);
  const setLaserOn = useDacStore((s) => s.setLaserOn);
  const viewMode = useDacStore((s) => s.viewMode);
  const setViewMode = useDacStore((s) => s.setViewMode);
  const layerVisible = useDacStore((s) => s.layerVisible);
  const setLayerVisible = useDacStore((s) => s.setLayerVisible);
  const showAllLayers = useDacStore((s) => s.showAllLayers);
  const setSelectedPart = useDacStore((s) => s.setSelectedPart);
  const setFocusPart = useDacStore((s) => s.setFocusPart);
  const simRunning = useDacStore((s) => s.simRunning);
  const simProgress = useDacStore((s) => s.simProgress);
  const startCompression = useDacStore((s) => s.startCompression);
  const resetSimulation = useDacStore((s) => s.resetSimulation);

  const gasketRatio = (LAYOUT.gasketOuterR / LAYOUT.culetR).toFixed(2);
  const holeRatio = (LAYOUT.gasketHoleR / LAYOUT.culetR).toFixed(2);

  return (
    <>
      <header className="hud-header">
        <div className="brand">
          <div className="brand-mark" />
          <div>
            <h1>Diamond Anvil Press</h1>
            <p>拧螺丝加压 · 对顶底尖 · 激光加热</p>
          </div>
        </div>
        <div className="header-right">
          <nav className="cross-nav" aria-label="Lab apps">
            <a className="nav-chip active" href="/">
              DAC
            </a>
            <a className="nav-chip" href={WALKER_URL} target="_blank" rel="noreferrer">
              Walker
            </a>
            <a className="nav-chip" href={HUB_URL} target="_blank" rel="noreferrer">
              对照站
            </a>
          </nav>
          <div className={`phase-pill ${phaseClass(phaseState)}`}>
            <span className="phase-dot" />
            {phaseLabel(phaseState)}
          </div>
        </div>
      </header>

      <aside className="hud-panel left">
        <h2>Telemetry</h2>
        <Gauge label="Pressure" value={pressureGPa} unit=" GPa" max={150} accent="#fbbf24" digits={1} />
        <Gauge label="Temp" value={temperatureK} unit=" K" max={3000} accent="#f87171" digits={0} />

        <RubySpectrum />

        <div className="sim-block">
          <h3>Compression + heat</h3>
          <p className="sim-desc">
            拧紧 4 颗螺丝 → 力板夹座 → 台面受力 → 底尖高压。垫片外径≈{gasketRatio}×culet，
            样品孔≈{holeRatio}×culet（Almax 比例示意）。
          </p>
          <label className="field-label">Medium</label>
          <div className="sim-actions" style={{ marginBottom: '0.55rem' }}>
            {(['He', 'Ne', 'methanol-ethanol', 'NaCl'] as MediumType[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`btn tiny ${medium === m ? 'primary' : 'ghost'}`}
                onClick={() => setMedium(m)}
              >
                {m === 'methanol-ethanol' ? 'MeOH/EtOH' : m}
              </button>
            ))}
          </div>
          <label className="cutaway-row" style={{ marginTop: 0 }}>
            <input
              type="checkbox"
              checked={laserOn}
              onChange={(ev) => setLaserOn(ev.target.checked)}
            />
            <span>Laser heating（双侧 LH-DAC）</span>
          </label>
          <div className="sim-actions" style={{ marginTop: '0.65rem' }}>
            <button
              type="button"
              className="btn primary"
              disabled={simRunning}
              onClick={startCompression}
            >
              {simRunning ? `Running… ${(simProgress * 100).toFixed(0)}%` : 'Start'}
            </button>
            <button type="button" className="btn ghost" onClick={resetSimulation}>
              Reset
            </button>
          </div>
          {simRunning && (
            <div className="sim-progress">
              <div style={{ width: `${simProgress * 100}%` }} />
            </div>
          )}
        </div>
      </aside>

      <aside className="hud-panel right">
        <h2>View</h2>
        <p className="panel-hint">
          <strong>加压：</strong>拧螺丝夹紧上下力板。
          <strong> 垫片：</strong>只在底尖之间的小箔片，不是大盘。
          <strong> 激光：</strong>沿光轴双侧穿过金刚石打到样品。
        </p>
        <div className="sim-actions" style={{ marginBottom: '0.65rem' }}>
          <button
            type="button"
            className={`btn tiny ${viewMode === 'procedural' ? 'primary' : 'ghost'}`}
            onClick={() => setViewMode('procedural')}
          >
            Procedural
          </button>
          <button
            type="button"
            className={`btn tiny ${viewMode === 'cad' ? 'primary' : 'ghost'}`}
            onClick={() => setViewMode('cad')}
          >
            FreeCAD mesh
          </button>
        </div>
        <ExplosionSlider />

        <div className="layer-block">
          <div className="layer-head">
            <h3>Layers</h3>
            <button type="button" className="btn tiny ghost" onClick={showAllLayers}>
              All
            </button>
          </div>
          {LAYERS.map(({ id, label }) => (
            <label key={id} className="layer-row">
              <input
                type="checkbox"
                checked={layerVisible[id]}
                onChange={(ev) => setLayerVisible(id, ev.target.checked)}
              />
              <button
                type="button"
                className="layer-name"
                onClick={() => {
                  setSelectedPart(id);
                  setFocusPart(id);
                }}
              >
                {label}
              </button>
            </label>
          ))}
        </div>

        <div className="legend">
          <div>
            <i style={{ background: '#b8c0c8' }} /> 加压螺丝 / 力板
          </div>
          <div>
            <i style={{ background: '#c8e8fa' }} /> 金刚石砧
          </div>
          <div>
            <i style={{ background: '#8a7460' }} /> 小垫片（~culet）
          </div>
          <div>
            <i style={{ background: '#ff4466' }} /> 激光加热束
          </div>
        </div>
        <p className="panel-hint tip">勾选 Laser heating 看双侧光路与样品热点</p>
      </aside>

      <PartCard />

      <footer className="hud-footer">
        <span>screws → plates → seats → culet pair · LH-DAC</span>
        <span>教学示意 · Almax 比例</span>
      </footer>
    </>
  );
}
