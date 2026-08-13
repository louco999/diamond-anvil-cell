import { useMemo } from 'react';
import { useDacStore } from '../store/useDacStore';
import {
  LAMBDA0_R1_NM,
  deltaLambdaR1Nm,
  rubySpectrum,
} from '../geometry/rubyScale';

/**
 * Live R1/R2 fluorescence spectrum that red-shifts with pressure (Mao-scale demo).
 */
export function RubySpectrum() {
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const show = useDacStore((s) => s.showRubySpectrum);
  const setShow = useDacStore((s) => s.setShowRubySpectrum);

  const spec = useMemo(() => rubySpectrum(pressureGPa), [pressureGPa]);
  const ambient = useMemo(() => rubySpectrum(0), []);

  const W = 280;
  const H = 120;
  const padL = 32;
  const padR = 10;
  const padT = 12;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const lMin = 690;
  const lMax = 710;
  const maxI = Math.max(...spec.intensity, ...ambient.intensity, 1);

  const toX = (L: number) => padL + ((L - lMin) / (lMax - lMin)) * plotW;
  const toY = (I: number) => padT + plotH - (I / maxI) * plotH;

  const pathFrom = (lambda: number[], intensity: number[]) =>
    lambda
      .map((L, i) => `${i === 0 ? 'M' : 'L'}${toX(L).toFixed(1)},${toY(intensity[i]).toFixed(1)}`)
      .join(' ');

  const ambientPath = pathFrom(ambient.lambda, ambient.intensity);
  const livePath = pathFrom(spec.lambda, spec.intensity);
  const dL = deltaLambdaR1Nm(pressureGPa);

  if (!show) {
    return (
      <div className="ruby-panel collapsed">
        <button type="button" className="btn tiny" onClick={() => setShow(true)}>
          Show Ruby R1
        </button>
      </div>
    );
  }

  return (
    <div className="ruby-panel" aria-label="Ruby R1 fluorescence spectrum">
      <div className="ruby-head">
        <div>
          <h3>Ruby R1 fluorescence</h3>
          <p className="ruby-sub">Mao-scale demo · not a lab certificate</p>
        </div>
        <button type="button" className="btn tiny ghost" onClick={() => setShow(false)}>
          Hide
        </button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="ruby-svg" role="img">
        {/* grid */}
        {[692, 696, 700, 704, 708].map((L) => (
          <line
            key={L}
            x1={toX(L)}
            y1={padT}
            x2={toX(L)}
            y2={padT + plotH}
            className="ruby-grid"
          />
        ))}
        <line
          x1={padL}
          y1={padT + plotH}
          x2={padL + plotW}
          y2={padT + plotH}
          className="ruby-axis"
        />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} className="ruby-axis" />

        {/* ambient ghost */}
        <path d={ambientPath} className="ruby-trace ambient" fill="none" />
        {/* live spectrum */}
        <path d={livePath} className="ruby-trace live" fill="none" />

        {/* R1 marker */}
        <line
          x1={toX(spec.r1)}
          y1={padT}
          x2={toX(spec.r1)}
          y2={padT + plotH}
          className="ruby-r1-line"
        />
        <circle cx={toX(spec.r1)} cy={toY(maxI * 0.92)} r={3.5} className="ruby-r1-dot" />

        {/* ambient R1 tick */}
        <line
          x1={toX(LAMBDA0_R1_NM)}
          y1={padT + plotH}
          x2={toX(LAMBDA0_R1_NM)}
          y2={padT + plotH + 4}
          className="ruby-axis"
        />

        <text x={padL} y={H - 8} className="ruby-label">
          λ (nm)
        </text>
        <text x={toX(lMin)} y={H - 8} className="ruby-tick" textAnchor="middle">
          {lMin}
        </text>
        <text x={toX(lMax)} y={H - 8} className="ruby-tick" textAnchor="middle">
          {lMax}
        </text>
        <text x={8} y={padT + 8} className="ruby-label" transform={`rotate(-90 8 ${padT + 40})`}>
          I
        </text>
      </svg>

      <div className="ruby-readout">
        <div>
          <span className="ruby-k">R1</span>
          <span className="ruby-v">{spec.r1.toFixed(2)} nm</span>
        </div>
        <div>
          <span className="ruby-k">Δλ</span>
          <span className="ruby-v">+{dL.toFixed(2)} nm</span>
        </div>
        <div>
          <span className="ruby-k">P(R1)</span>
          <span className="ruby-v">{pressureGPa.toFixed(1)} GPa</span>
        </div>
      </div>
      <p className="ruby-note">
        灰线 = 常压 R1/R2；粉线随压红移。P = (A/B)[(λ/λ₀)ᴮ−1]，A=1904 GPa，B=7.665。
      </p>
    </div>
  );
}
