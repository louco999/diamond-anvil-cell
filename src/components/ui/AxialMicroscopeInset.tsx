import { useMemo } from 'react';
import { useDacStore } from '../../store/useDacStore';
import {
  blackbodyGlowStrength,
  blackbodyHex,
  computeRubyReadout,
  CULET_SPECS,
  MEDIUM_INFO,
} from '../../physics/rubyScale';
import { culetRadii, sampleChamberRadius } from '../../geometry/dimensions';

function polygonPoints(cx: number, cy: number, r: number, sides = 16): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 - Math.PI / sides;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Live Axial Optical Microscope View Inset (SVG):
 * Top-down transmitted/reflected optical micrograph looking directly down the diamond table
 * into the pre-indented Rhenium gasket chamber.
 */
export function AxialMicroscopeInset() {
  const pressureGPa = useDacStore((s) => s.pressureGPa);
  const temperatureK = useDacStore((s) => s.temperatureK);
  const laserOn = useDacStore((s) => s.laserOn);
  const xrdOn = useDacStore((s) => s.xrdOn);
  const culetType = useDacStore((s) => s.culetType);
  const medium = useDacStore((s) => s.medium);
  const rubyScale = useDacStore((s) => s.rubyScale);
  const lang = useDacStore((s) => s.lang);
  const theme = useDacStore((s) => s.theme);

  const spec = CULET_SPECS[culetType];
  const { flatR, outerR } = culetRadii(culetType);
  const holeRWorld = sampleChamberRadius(pressureGPa, culetType);
  const rubyReadout = computeRubyReadout(pressureGPa, rubyScale, medium);
  const glow = blackbodyGlowStrength(temperatureK, laserOn);
  const bbHex = blackbodyHex(temperatureK);
  const med = MEDIUM_INFO[medium];

  const size = 186;
  const cx = size / 2;
  const cy = size / 2;
  // Map outer 300 µm culet diameter cleanly to radius = 72 px (so 150 µm -> 72 px => 0.48 px/µm)
  const pxPerUm = 72 / (spec.outerDiameterUm * 0.5);

  const outerCuletPx = outerR * 10000 * pxPerUm;
  const flatCuletPx = flatR * 10000 * pxPerUm;
  const holePx = Math.max(12, holeRWorld * 10000 * pxPerUm);
  const samplePx = holePx * 0.48 * (1 - (pressureGPa / 200) * 0.08);
  const rubyPx = Math.max(3.2, holePx * 0.16);

  const outerPoly = useMemo(() => polygonPoints(cx, cy, outerCuletPx, 16), [cx, cy, outerCuletPx]);
  const innerPoly = useMemo(() => polygonPoints(cx, cy, flatCuletPx, 16), [cx, cy, flatCuletPx]);

  // Calibrated 50 µm or 100 µm micrograph scale bar
  const barUm = spec.flatDiameterUm <= 100 ? 50 : 100;
  const barPx = barUm * pxPerUm;

  const isBeveled = spec.bevelDeg > 0;
  const holeDiaUm = Math.round(holeRWorld * 20000);
  const isPaper = theme === 'paper';

  return (
    <section className="panel-card">
      <div className="panel-card-header">
        <h3 className="card-title">
          Axial Microscope View
          {lang === 'bilingual' && <span className="zh-sub">轴向显微视场</span>}
        </h3>
        <span className="mono-badge">Ø {holeDiaUm} µm</span>
      </div>

      <div className="microscope-wrap">
        <svg
          className="microscope-svg"
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label="Top-down diamond anvil cell axial microscope view"
        >
          <defs>
            <radialGradient id="microGasketBg" cx="50%" cy="50%" r="54%">
              <stop offset="0%" stopColor={isPaper ? '#b8aea2' : '#4a433d'} />
              <stop offset="68%" stopColor={isPaper ? '#968a7d' : '#322d29'} />
              <stop offset="100%" stopColor={isPaper ? '#6e645b' : '#1e1b18'} />
            </radialGradient>

            <radialGradient id="laserHotspotGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={Math.min(1, 0.35 + glow * 0.65)} />
              <stop offset="32%" stopColor={bbHex} stopOpacity={Math.min(0.95, 0.25 + glow * 0.72)} />
              <stop offset="72%" stopColor="#dc2626" stopOpacity={glow * 0.35} />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
            </radialGradient>

            <clipPath id="eyepieceClip">
              <circle cx={cx} cy={cy} r={size * 0.47} />
            </clipPath>
          </defs>

          <g clipPath="url(#eyepieceClip)">
            {/* Pre-indented Rhenium Gasket Background */}
            <rect x="0" y="0" width={size} height={size} fill="url(#microGasketBg)" />

            {/* Subtle Radial Pavilion Facet Rays outside Culet */}
            {Array.from({ length: 16 }).map((_, i) => {
              const a = (i / 16) * Math.PI * 2 - Math.PI / 16;
              return (
                <line
                  key={i}
                  x1={cx + Math.cos(a) * outerCuletPx}
                  y1={cy + Math.sin(a) * outerCuletPx}
                  x2={cx + Math.cos(a) * size * 0.55}
                  y2={cy + Math.sin(a) * size * 0.55}
                  stroke={isPaper ? 'rgba(255,255,255,0.28)' : 'rgba(226,232,240,0.16)'}
                  strokeWidth="0.7"
                />
              );
            })}

            {/* Outer 16-gon Culet / Bevel Outline (300 µm) */}
            <polygon
              points={outerPoly}
              fill={isBeveled ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.14)'}
              stroke={isPaper ? 'rgba(15,23,42,0.62)' : 'rgba(186,230,253,0.68)'}
              strokeWidth="1.2"
            />

            {/* Inner 16-gon Bevel Flat Ring (when 150/300 or 50/300 megabar) */}
            {isBeveled && (
              <polygon
                points={innerPoly}
                fill="rgba(255,255,255,0.08)"
                stroke={isPaper ? 'rgba(2,132,199,0.78)' : 'rgba(56,189,248,0.85)'}
                strokeWidth="1.05"
                strokeDasharray="3 2"
              />
            )}

            {/* Laser-Drilled Central Sample Chamber Cavity (PTM-filled) */}
            <circle
              cx={cx}
              cy={cy}
              r={holePx}
              fill={isPaper ? '#e8f4fc' : '#132135'}
              stroke={isPaper ? '#334155' : '#94a3b8'}
              strokeWidth="1.35"
            />
            <circle cx={cx} cy={cy} r={holePx - 1} fill={med.color} fillOpacity="0.28" />

            {/* Translucent KCl Thermal Insulator Disc */}
            <circle
              cx={cx}
              cy={cy}
              r={holePx * 0.78}
              fill="none"
              stroke={isPaper ? 'rgba(100,116,139,0.4)' : 'rgba(203,213,225,0.3)'}
              strokeWidth="0.7"
              strokeDasharray="2 2"
            />

            {/* Central Sample Disc */}
            <circle
              cx={cx}
              cy={cy}
              r={samplePx}
              fill={isPaper ? '#334155' : '#475569'}
              stroke={isPaper ? '#0f172a' : '#cbd5e1'}
              strokeWidth="0.8"
            />

            {/* Glowing Ruby Calibrant Micro-Sphere */}
            <circle
              cx={cx - holePx * 0.62}
              cy={cy + holePx * 0.25}
              r={rubyPx}
              fill={rubyReadout.visualHex}
              stroke="#fff1f2"
              strokeWidth="0.7"
            />

            {/* Au / Pt Metallic X-Ray Calibrant Foil Flake */}
            <polygon
              points={polygonPoints(cx + holePx * 0.62, cy - holePx * 0.22, rubyPx * 1.05, 6)}
              fill="#f5c542"
              stroke="#92400e"
              strokeWidth="0.65"
            />

            {/* Centered Double-Sided 1064 nm Laser Heating Hotspot */}
            {laserOn && (
              <g>
                <circle
                  cx={cx}
                  cy={cy}
                  r={Math.max(8, samplePx * (0.95 + glow * 0.6))}
                  fill="url(#laserHotspotGrad)"
                />
                {/* Laser focal crosshair reticle */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={Math.max(5.5, samplePx * 0.62)}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="0.75"
                  strokeDasharray="2 1.8"
                  opacity="0.85"
                />
              </g>
            )}

            {/* Synchrotron 30 keV X-ray Micro-Beam Spot Indicator */}
            {xrdOn && (
              <g>
                <circle
                  cx={cx}
                  cy={cy}
                  r="3.2"
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="1.2"
                />
                <line x1={cx - 7} x2={cx + 7} y1={cy} y2={cy} stroke="#0ea5e9" strokeWidth="0.7" />
                <line x1={cx} x2={cx} y1={cy - 7} y2={cy + 7} stroke="#0ea5e9" strokeWidth="0.7" />
              </g>
            )}

            {/* Eyepiece Calibrated Micrograph Scale Bar (centered inside bottom safe chord) */}
            <g transform={`translate(${(cx - barPx * 0.5).toFixed(1)}, ${(cy + size * 0.36).toFixed(1)})`}>
              <rect
                x="-8"
                y="-13"
                width={barPx + 16}
                height="18"
                rx="4"
                fill={isPaper ? 'rgba(255,255,255,0.88)' : 'rgba(9,13,22,0.82)'}
                stroke={isPaper ? 'rgba(15,23,42,0.14)' : 'rgba(148,163,184,0.28)'}
                strokeWidth="0.7"
              />
              <line
                x1="0"
                x2={barPx}
                y1="1.5"
                y2="1.5"
                stroke={isPaper ? '#0f172a' : '#f8fafc'}
                strokeWidth="1.9"
              />
              <line
                x1="0"
                x2="0"
                y1="-1.5"
                y2="1.5"
                stroke={isPaper ? '#0f172a' : '#f8fafc'}
                strokeWidth="1.4"
              />
              <line
                x1={barPx}
                x2={barPx}
                y1="-1.5"
                y2="1.5"
                stroke={isPaper ? '#0f172a' : '#f8fafc'}
                strokeWidth="1.4"
              />
              <text
                x={barPx / 2}
                y="-3"
                textAnchor="middle"
                className="micro-scale-text"
              >
                {barUm} µm
              </text>
            </g>
          </g>

          {/* Microscope Circular Eyepiece Bezel */}
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.47}
            fill="none"
            className="micro-bezel"
            strokeWidth="2"
          />
        </svg>

        {/* Legend Stack beside Eyepiece */}
        <div className="micro-legend">
          <div className="micro-leg-row">
            <span className="dot" style={{ background: '#0284c7' }} />
            <span>{spec.labelEn}</span>
          </div>
          <div className="micro-leg-row">
            <span className="dot" style={{ background: rubyReadout.visualHex }} />
            <span>Ruby · {rubyReadout.r1Nm.toFixed(1)} nm</span>
          </div>
          <div className="micro-leg-row">
            <span className="dot" style={{ background: '#f5c542' }} />
            <span>Au XRD Calibrant</span>
          </div>
          <div className="micro-leg-row">
            <span className="dot" style={{ background: med.color, border: '1px solid #64748b' }} />
            <span>PTM: {medium}</span>
          </div>
          {laserOn && (
            <div className="micro-leg-row">
              <span className="dot" style={{ background: glow > 0.05 ? bbHex : '#ef4444' }} />
              <span>LH: {Math.round(temperatureK)} K</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
