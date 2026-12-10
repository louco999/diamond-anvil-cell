import { useDacStore } from '../../store/useDacStore';
import {
  computeClampForceKN,
  CULET_SPECS,
  MEDIUM_INFO,
} from '../../physics/rubyScale';
import { culetGapUm } from '../../geometry/dimensions';
import { PART_META } from '../../types/dac';
import type {
  CuletType,
  CutawayMode,
  MediumType,
  PartId,
  SeatType,
} from '../../types/dac';

const MEDIUM_LIST: MediumType[] = ['He', 'Ne', 'MeOH-EtOH', 'NaCl', 'KCl'];
const CULET_LIST: CuletType[] = ['300-flat', '150-300-bevel', '50-300-megabar'];
const CUTAWAY_LIST: Array<{ id: CutawayMode; en: string; zh: string }> = [
  { id: 'none', en: 'Full', zh: '完整' },
  { id: 'quarter', en: '90° Cut', zh: '90°剖视' },
  { id: 'half', en: '180° Half', zh: '180°纵剖' },
];
const LAYER_PARTS: PartId[] = [
  'cell-body',
  'piston',
  'drive-screws',
  'belleville',
  'wc-seats',
  'diamonds',
  'gasket',
  'sample-chamber',
  'ruby',
];

export function LeftControls() {
  const cleanMode = useDacStore((s) => s.cleanMode);
  const lang = useDacStore((s) => s.lang);

  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const setPressureGPa = useDacStore((s) => s.setPressureGPa);
  const temperatureK = useDacStore((s) => s.temperatureK);
  const setTemperatureK = useDacStore((s) => s.setTemperatureK);
  const laserOn = useDacStore((s) => s.laserOn);
  const setLaserOn = useDacStore((s) => s.setLaserOn);
  const xrdOn = useDacStore((s) => s.xrdOn);
  const setXrdOn = useDacStore((s) => s.setXrdOn);

  const simRunning = useDacStore((s) => s.simRunning);
  const startRunPT = useDacStore((s) => s.startRunPT);
  const stopRunPT = useDacStore((s) => s.stopRunPT);
  const resetAll = useDacStore((s) => s.resetAll);

  const seatType = useDacStore((s) => s.seatType);
  const setSeatType = useDacStore((s) => s.setSeatType);
  const culetType = useDacStore((s) => s.culetType);
  const setCuletType = useDacStore((s) => s.setCuletType);
  const medium = useDacStore((s) => s.medium);
  const setMedium = useDacStore((s) => s.setMedium);
  const cutaway = useDacStore((s) => s.cutaway);
  const setCutaway = useDacStore((s) => s.setCutaway);
  const explosion = useDacStore((s) => s.explosion);
  const setExplosion = useDacStore((s) => s.setExplosion);
  const viewMode = useDacStore((s) => s.viewMode);
  const setViewMode = useDacStore((s) => s.setViewMode);

  const layerVisible = useDacStore((s) => s.layerVisible);
  const setLayerVisible = useDacStore((s) => s.setLayerVisible);
  const showAllLayers = useDacStore((s) => s.showAllLayers);
  const selectedPart = useDacStore((s) => s.selectedPart);
  const setSelectedPart = useDacStore((s) => s.setSelectedPart);
  const setHoveredPart = useDacStore((s) => s.setHoveredPart);

  if (cleanMode) return null;

  const forceKN = computeClampForceKN(pressureGPa, culetType);
  const gapUm = culetGapUm(pressureGPa, culetType);
  const culetSpec = CULET_SPECS[culetType];
  const overCuletLimit = pressureGPa > culetSpec.maxPressureGPa;

  return (
    <aside className="side-panel side-panel-left" aria-label="Apparatus & P-T Controls">
      {/* 1. P–T Conditions & Optical / Synchrotron Modes */}
      <section className="panel-card">
        <div className="panel-card-header">
          <h3 className="card-title">
            P–T & Beam Conditions
            {lang === 'bilingual' && <span className="zh-sub">温压与光束模式</span>}
          </h3>
          <div className="inline-actions">
            <button
              type="button"
              className={`mini-action ${simRunning ? 'is-running' : 'is-primary'}`}
              onClick={simRunning ? stopRunPT : startRunPT}
            >
              {simRunning ? 'Stop' : 'Run P–T'}
            </button>
            <button type="button" className="mini-action" onClick={resetAll}>
              Reset
            </button>
          </div>
        </div>

        {/* Pressure Slider (0 - 200 GPa) */}
        <div className="slider-block">
          <div className="slider-head">
            <label htmlFor="dac-pressure-slider">
              Pressure {lang === 'bilingual' && <span className="zh-inline">压力</span>}
            </label>
            <span className={`mono-readout ${overCuletLimit ? 'text-warn' : ''}`}>
              {pressureGPa.toFixed(1)} GPa
            </span>
          </div>
          <input
            id="dac-pressure-slider"
            type="range"
            min={0}
            max={200}
            step={0.5}
            value={pressureGPa}
            onChange={(e) => setPressureGPa(Number(e.target.value))}
          />
          {overCuletLimit && (
            <div className="micro-warning">
              Exceeds typical {culetSpec.labelEn} rating ({culetSpec.maxPressureGPa} GPa) — switch to smaller beveled culet!
            </div>
          )}
        </div>

        {/* Temperature Slider (300 - 4000 K) */}
        <div className="slider-block">
          <div className="slider-head">
            <label htmlFor="dac-temp-slider">
              Laser T {lang === 'bilingual' && <span className="zh-inline">双面激光温度</span>}
            </label>
            <span className="mono-readout">
              {laserOn ? `${Math.round(temperatureK)} K` : '300 K (Off)'}
            </span>
          </div>
          <input
            id="dac-temp-slider"
            type="range"
            min={300}
            max={4000}
            step={25}
            value={temperatureK}
            onChange={(e) => setTemperatureK(Number(e.target.value))}
          />
        </div>

        {/* Optical & Synchrotron Mode Toggles */}
        <div className="beam-toggle-row">
          <button
            type="button"
            className={`beam-toggle ${laserOn ? 'is-laser-on' : ''}`}
            onClick={() => setLaserOn(!laserOn)}
          >
            <span className="beam-dot dot-laser" />
            <span>
              1064 nm LH {lang === 'bilingual' ? '双面激光' : 'Laser'}
            </span>
          </button>

          <button
            type="button"
            className={`beam-toggle ${xrdOn ? 'is-xrd-on' : ''}`}
            onClick={() => setXrdOn(!xrdOn)}
          >
            <span className="beam-dot dot-xrd" />
            <span>
              30 keV XRD {lang === 'bilingual' ? '衍射锥' : 'Cones'}
            </span>
          </button>
        </div>

        {/* Live Mechanical Telemetry */}
        <div className="metric-grid metric-grid-3">
          <div className="metric-cell">
            <span className="metric-k">Clamp Load</span>
            <span className="metric-v">{forceKN.toFixed(1)} kN</span>
          </div>
          <div className="metric-cell">
            <span className="metric-k">Gap (Re)</span>
            <span className="metric-v">{gapUm.toFixed(1)} µm</span>
          </div>
          <div className="metric-cell">
            <span className="metric-k">Aperture</span>
            <span className="metric-v">
              {seatType === 'boehler-almax' ? '70° Cone' : '36° Slot'}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Cell & Anvil Engineering */}
      <section className="panel-card">
        <div className="panel-card-header">
          <h3 className="card-title">
            Anvil & Section Engineering
            {lang === 'bilingual' && <span className="zh-sub">压砧与剖切工程</span>}
          </h3>
        </div>

        {/* Backing Plate Seat Type */}
        <div className="field-block">
          <span className="field-label">
            WC Backing Seat {lang === 'bilingual' && <span className="zh-inline">碳化钨垫块</span>}
          </span>
          <div className="seg-group seg-group-2">
            {(
              [
                ['boehler-almax', 'Boehler-Almax 70°'],
                ['standard-flat', 'Standard Flat WC'],
              ] as Array<[SeatType, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`seg-btn ${seatType === id ? 'is-active' : ''}`}
                onClick={() => setSeatType(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Culet Geometry Profile */}
        <div className="field-block">
          <span className="field-label">
            Diamond Culet {lang === 'bilingual' && <span className="zh-inline">压砧砧面</span>}
          </span>
          <div className="seg-group seg-group-3">
            {CULET_LIST.map((id) => (
              <button
                key={id}
                type="button"
                className={`seg-btn ${culetType === id ? 'is-active' : ''}`}
                onClick={() => setCuletType(id)}
                title={CULET_SPECS[id].labelZh}
              >
                {id === '300-flat'
                  ? '300 µm'
                  : id === '150-300-bevel'
                    ? '150/300°'
                    : '50/300 Mbar'}
              </button>
            ))}
          </div>
        </div>

        {/* Pressure-Transmitting Medium */}
        <div className="field-block">
          <span className="field-label">
            Pressure Medium {lang === 'bilingual' && <span className="zh-inline">传压介质</span>}
          </span>
          <div className="seg-group seg-group-5">
            {MEDIUM_LIST.map((m) => (
              <button
                key={m}
                type="button"
                className={`seg-btn ${medium === m ? 'is-active' : ''}`}
                onClick={() => setMedium(m)}
                title={MEDIUM_INFO[m].noteEn}
              >
                {m === 'MeOH-EtOH' ? 'M:E' : m}
              </button>
            ))}
          </div>
        </div>

        {/* Architectural Cutaway Mode */}
        <div className="field-block">
          <span className="field-label">
            Section Cutaway {lang === 'bilingual' && <span className="zh-inline">剖面角度</span>}
          </span>
          <div className="seg-group seg-group-3">
            {CUTAWAY_LIST.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`seg-btn ${cutaway === item.id ? 'is-active' : ''}`}
                onClick={() => setCutaway(item.id)}
              >
                {lang === 'bilingual' ? item.zh : item.en}
              </button>
            ))}
          </div>
        </div>

        {/* Coaxial Explosion Slider */}
        <div className="slider-block">
          <div className="slider-head">
            <label htmlFor="dac-explode-slider">
              Axial Explosion {lang === 'bilingual' && <span className="zh-inline">轴向爆炸展开</span>}
            </label>
            <span className="mono-readout">{Math.round(explosion * 100)}%</span>
          </div>
          <input
            id="dac-explode-slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explosion}
            onChange={(e) => setExplosion(Number(e.target.value))}
          />
        </div>

        {/* Geometry Mode (Hero Studio B-Rep vs FreeCAD Core STL) */}
        <div className="field-block">
          <span className="field-label">
            3D Model Source {lang === 'bilingual' && <span className="zh-inline">三维模型</span>}
          </span>
          <div className="seg-group seg-group-2">
            <button
              type="button"
              className={`seg-btn ${viewMode === 'studio' ? 'is-active' : ''}`}
              onClick={() => setViewMode('studio')}
            >
              Studio B-Rep
            </button>
            <button
              type="button"
              className={`seg-btn ${viewMode === 'cad' ? 'is-active' : ''}`}
              onClick={() => setViewMode('cad')}
            >
              FreeCAD STL
            </button>
          </div>
        </div>
      </section>

      {/* 3. Component Visibility Layers */}
      <section className="panel-card">
        <div className="panel-card-header">
          <h3 className="card-title">
            Assembly Layers
            {lang === 'bilingual' && <span className="zh-sub">装配部件图层</span>}
          </h3>
          <button type="button" className="mini-action" onClick={showAllLayers}>
            Show All
          </button>
        </div>

        <div className="layer-list">
          {LAYER_PARTS.map((id) => {
            const meta = PART_META[id];
            const vis = layerVisible[id];
            const isSel = selectedPart === id;
            return (
              <div
                key={id}
                className={`layer-row ${isSel ? 'is-selected' : ''} ${!vis ? 'is-muted' : ''}`}
                onMouseEnter={() => setHoveredPart(id)}
                onMouseLeave={() => setHoveredPart(null)}
              >
                <button
                  type="button"
                  className="layer-select-btn"
                  onClick={() => setSelectedPart(isSel ? null : id)}
                >
                  <span className="dot" style={{ background: meta.swatch }} />
                  <span className="layer-name">
                    {meta.shortEn}
                    {lang === 'bilingual' && (
                      <span className="layer-zh"> {meta.shortZh}</span>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  className={`eye-btn ${vis ? 'is-on' : ''}`}
                  onClick={() => setLayerVisible(id, !vis)}
                  title={vis ? 'Hide component' : 'Show component'}
                  aria-label={`Toggle ${meta.shortEn}`}
                >
                  {vis ? '●' : '○'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
