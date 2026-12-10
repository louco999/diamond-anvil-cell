import { useMemo } from 'react';
import { useDacStore } from '../../store/useDacStore';
import {
  computeRubyReadout,
  evaluateRubySpectrum,
  RUBY_SCALES,
} from '../../physics/rubyScale';
import type { RubyScaleId } from '../../types/dac';

const SCALE_IDS: RubyScaleId[] = ['ruby2020', 'mao1986', 'dewaele2008'];

/**
 * Interactive Publication-Grade Ruby R1/R2 Fluorescence Spectrum (SVG):
 * - Switchable standards: Ruby2020 (Shen et al. 2020), Mao (1986), Dewaele (2008)
 * - Dashed ambient reference at 694.25 nm + ghost ambient doublet
 * - Live shifted & non-hydrostatically broadened R1/R2 doublet with hydrostaticity badge
 */
export function RubySpectrumPlot() {
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const medium = useDacStore((s) => s.medium);
  const rubyScale = useDacStore((s) => s.rubyScale);
  const setRubyScale = useDacStore((s) => s.setRubyScale);
  const lang = useDacStore((s) => s.lang);

  const readout = useMemo(
    () => computeRubyReadout(pressureGPa, rubyScale, medium),
    [medium, pressureGPa, rubyScale],
  );

  // Dynamic wavelength axis smoothly framing both 694.25 nm ambient ref and live shifted R1 peak
  const minNm = 689;
  const maxNm = useMemo(() => {
    const needed = readout.r1Nm + Math.max(9, readout.fwhmNm * 4);
    if (needed <= 718) return 720;
    if (needed <= 738) return 740;
    if (needed <= 758) return 760;
    return 780;
  }, [readout.fwhmNm, readout.r1Nm]);

  const W = 286;
  const H = 136;
  const padL = 20;
  const padR = 14;
  const padT = 22;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (nm: number) => padL + ((nm - minNm) / (maxNm - minNm)) * plotW;
  const yOf = (val: number) => padT + (1 - Math.min(1.08, Math.max(0, val)) / 1.1) * plotH;

  const { livePath, liveArea, refPath, ticks } = useMemo(() => {
    const N = 140;
    const ptsLive: string[] = [];
    const ptsRef: string[] = [];
    const l0 = readout.scale.lambda0;
    const r20 = l0 - readout.scale.r2Split0;

    for (let i = 0; i <= N; i++) {
      const nm = minNm + ((maxNm - minNm) * i) / N;
      const x = xOf(nm);
      const yLive = yOf(
        evaluateRubySpectrum(
          nm,
          readout.r1Nm,
          readout.r2Nm,
          readout.fwhmNm,
          readout.hydrostaticState,
        ),
      );
      const yRef = yOf(evaluateRubySpectrum(nm, l0, r20, 0.68, 'hydrostatic'));
      ptsLive.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yLive.toFixed(1)}`);
      ptsRef.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yRef.toFixed(1)}`);
    }

    const base = yOf(0).toFixed(1);
    const liveD = ptsLive.join(' ');
    const areaD = `${liveD} L${xOf(maxNm).toFixed(1)},${base} L${xOf(minNm).toFixed(1)},${base} Z`;

    const step = maxNm - minNm > 55 ? 20 : 10;
    const tickList: number[] = [];
    for (let t = Math.ceil(minNm / step) * step; t <= maxNm; t += step) {
      tickList.push(t);
    }

    return {
      livePath: liveD,
      liveArea: areaD,
      refPath: ptsRef.join(' '),
      ticks: tickList,
    };
  }, [maxNm, readout]);

  const xRef = xOf(readout.scale.lambda0);
  const xR1 = xOf(readout.r1Nm);
  const xR2 = xOf(readout.r2Nm);

  const hydroBadgeClass =
    readout.hydrostaticState === 'hydrostatic'
      ? 'badge-ok'
      : readout.hydrostaticState === 'quasi'
        ? 'badge-warn'
        : 'badge-danger';

  const hydroLabel =
    readout.hydrostaticState === 'hydrostatic'
      ? lang === 'bilingual'
        ? 'Hydrostatic 静水压'
        : 'Hydrostatic'
      : readout.hydrostaticState === 'quasi'
        ? lang === 'bilingual'
          ? 'Quasi-Hydro 准静水压'
          : 'Quasi-Hydrostatic'
        : lang === 'bilingual'
          ? 'Non-Hydro 非静水压'
          : 'Non-Hydrostatic';

  return (
    <section className="panel-card">
      <div className="panel-card-header">
        <div>
          <h3 className="card-title">
            Ruby R₁/R₂ Fluorescence
            {lang === 'bilingual' && <span className="zh-sub">红宝石荧光标压谱</span>}
          </h3>
        </div>
        <span className={`status-pill ${hydroBadgeClass}`}>{hydroLabel}</span>
      </div>

      {/* Calibration Standard Switcher */}
      <div className="seg-group seg-group-3">
        {SCALE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className={`seg-btn ${rubyScale === id ? 'is-active' : ''}`}
            onClick={() => setRubyScale(id)}
            title={RUBY_SCALES[id].citation}
          >
            {id === 'ruby2020' ? 'Ruby2020' : id === 'mao1986' ? 'Mao 86' : 'Dewaele 08'}
          </button>
        ))}
      </div>

      {/* Interactive SVG Spectrum */}
      <svg
        className="ruby-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Ruby fluorescence pressure shift spectrum"
      >
        <defs>
          <linearGradient id="rubyPeakGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={readout.visualHex} stopOpacity="0.44" />
            <stop offset="100%" stopColor={readout.visualHex} stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {/* Subtle Horizontal Grid */}
        {[0.25, 0.5, 0.75, 1.0].map((g) => (
          <line
            key={g}
            x1={padL}
            x2={W - padR}
            y1={yOf(g)}
            y2={yOf(g)}
            className="plot-grid"
          />
        ))}

        {/* Ambient Reference Dashed Line & Ghost Curve (694.25 nm) */}
        <line
          x1={xRef}
          x2={xRef}
          y1={padT}
          y2={H - padB}
          className="plot-ref-line"
        />
        <path d={refPath} className="plot-ref-curve" fill="none" />
        <text x={Math.max(padL, xRef - 2)} y={12} className="plot-ref-label">
          λ₀ {readout.scale.lambda0.toFixed(2)}
        </text>

        {/* Live Shifted & Broadened Ruby Doublet */}
        <path d={liveArea} fill="url(#rubyPeakGrad)" />
        <path
          d={livePath}
          fill="none"
          stroke={readout.visualHex}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />

        {/* Peak Markers R1 & R2 */}
        <circle cx={xR1} cy={yOf(1.0)} r="2.7" fill={readout.visualHex} />
        <text
          x={xR1 > W - padR - 22 ? xR1 - 6 : xR1 + 5}
          y={xR1 - xRef > 56 ? 12 : padT + 10}
          textAnchor={xR1 > W - padR - 22 ? 'end' : 'start'}
          className="plot-peak-label"
          fill={readout.visualHex}
        >
          R₁
        </text>
        {xR1 - xR2 > 5 && (
          <text
            x={Math.max(padL + 2, xR2 - 12)}
            y={yOf(0.62) - 4}
            className="plot-r2-label"
          >
            R₂
          </text>
        )}

        {/* Axes */}
        <line x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} className="plot-axis" />
        <line x1={padL} x2={padL} y1={padT} y2={H - padB} className="plot-axis" />

        {/* X Wavelength Ticks */}
        {ticks.map((nm) => {
          const tx = xOf(nm);
          return (
            <g key={nm}>
              <line x1={tx} x2={tx} y1={H - padB} y2={H - padB + 3.5} className="plot-axis" />
              <text x={tx} y={H - 16} textAnchor="middle" className="plot-tick">
                {nm}
              </text>
            </g>
          );
        })}
        <text
          x={padL + plotW * 0.5}
          y={H - 4}
          textAnchor="middle"
          className="plot-unit"
        >
          Wavelength (nm)
        </text>
      </svg>

      {/* Numerical Telemetry Row */}
      <div className="metric-grid metric-grid-4">
        <div className="metric-cell">
          <span className="metric-k">λ(R₁)</span>
          <span className="metric-v">{readout.r1Nm.toFixed(2)} nm</span>
        </div>
        <div className="metric-cell">
          <span className="metric-k">Δλ</span>
          <span className="metric-v">+{readout.deltaR1Nm.toFixed(2)}</span>
        </div>
        <div className="metric-cell">
          <span className="metric-k">FWHM</span>
          <span className="metric-v">{readout.fwhmNm.toFixed(2)} nm</span>
        </div>
        <div className="metric-cell">
          <span className="metric-k">R₁−R₂</span>
          <span className="metric-v">{readout.r1r2SplitNm.toFixed(2)} nm</span>
        </div>
      </div>

      <div className="citation-foot">
        {readout.scale.citation} · {medium} limit {readout.hydrostaticLimitGPa} GPa
      </div>
    </section>
  );
}
