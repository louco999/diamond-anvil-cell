import { useMemo } from 'react';
import { useDacStore } from '../../store/useDacStore';
import { RubySpectrumPlot } from './RubySpectrumPlot';
import { AxialMicroscopeInset } from './AxialMicroscopeInset';
import { computeXrdState } from '../../physics/rubyScale';
import { PART_META } from '../../types/dac';

export function RightDiagnostics() {
  const cleanMode = useDacStore((s) => s.cleanMode);
  const lang = useDacStore((s) => s.lang);
  const xrdOn = useDacStore((s) => s.xrdOn);
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const selectedPart = useDacStore((s) => s.selectedPart);
  const setSelectedPart = useDacStore((s) => s.setSelectedPart);

  const xrdState = useMemo(() => computeXrdState(pressureGPa, 30.0), [pressureGPa]);

  if (cleanMode) return null;

  const partInfo = selectedPart ? PART_META[selectedPart] : null;

  return (
    <aside className="side-panel side-panel-right" aria-label="Scientific Diagnostics">
      {/* 1. Interactive Ruby Fluorescence Pressure Spectrum */}
      <RubySpectrumPlot />

      {/* 2. Live Axial Optical Microscope View Inset */}
      <AxialMicroscopeInset />

      {/* 3. Live Synchrotron XRD Birch-Murnaghan Readout (when XRD is active) */}
      {xrdOn && (
        <section className="panel-card">
          <div className="panel-card-header">
            <h3 className="card-title">
              Synchrotron XRD (30 keV)
              {lang === 'bilingual' && <span className="zh-sub">同步辐射衍射</span>}
            </h3>
            <span className="mono-badge">λ = {xrdState.wavelengthAngstrom.toFixed(4)} Å</span>
          </div>

          <div className="xrd-meta-row">
            <span>Au Calibrant EOS (BM3)</span>
            <span className="mono-readout">V/V₀ = {xrdState.vOverV0.toFixed(4)}</span>
          </div>

          <div className="metric-grid metric-grid-3">
            {xrdState.rings.map((ring) => (
              <div key={ring.hkl} className="metric-cell">
                <span className="metric-k" style={{ color: ring.color }}>
                  Au {ring.hkl}
                </span>
                <span className="metric-v">2θ {ring.twoThetaDeg.toFixed(2)}°</span>
                <span className="metric-sub">d = {ring.dSpacingAngstrom.toFixed(3)} Å</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Selected Component Engineering Specification Card */}
      {partInfo && (
        <section className="panel-card part-inspector-card">
          <div className="panel-card-header">
            <h3 className="card-title">
              <span className="dot" style={{ background: partInfo.swatch }} />
              {partInfo.nameEn}
            </h3>
            <button
              type="button"
              className="mini-action"
              onClick={() => setSelectedPart(null)}
            >
              ×
            </button>
          </div>
          {lang === 'bilingual' && (
            <div className="inspector-zh">{partInfo.nameZh}</div>
          )}
          <div className="inspector-specs">
            <div>
              <strong>Material:</strong> {partInfo.materialEn}
            </div>
            <div>
              <strong>Geometry:</strong> {partInfo.dimensions}
            </div>
          </div>
          <p className="inspector-desc">{partInfo.summaryEn}</p>
          {lang === 'bilingual' && (
            <p className="inspector-desc inspector-desc-zh">{partInfo.summaryZh}</p>
          )}
        </section>
      )}
    </aside>
  );
}
