import { useEffect, useMemo, useState } from 'react';
import { useDacStore } from '../../store/useDacStore';
import type { SceneOverlaySnapshot } from '../../types/dac';
import { sceneBridge } from '../../utils/sceneBridge';
import { computeCalloutLayout } from '../../utils/overlayLayout';

/**
 * 3D -> 2D Smart Leader-Line Callout Annotation Layer.
 * Places left/right stacked labels strictly inside the unobstructed central canvas
 * (never behind sidebars) with >= 34px guaranteed non-overlapping vertical spacing.
 */
export function CalloutOverlay() {
  const showCallouts = useDacStore((s) => s.showCallouts);
  const lang = useDacStore((s) => s.lang);
  const theme = useDacStore((s) => s.theme);
  const cleanMode = useDacStore((s) => s.cleanMode);
  const hoveredPart = useDacStore((s) => s.hoveredPart);
  const selectedPart = useDacStore((s) => s.selectedPart);
  const setHoveredPart = useDacStore((s) => s.setHoveredPart);
  const setSelectedPart = useDacStore((s) => s.setSelectedPart);

  const [snap, setSnap] = useState<SceneOverlaySnapshot | null>(() =>
    sceneBridge.getLatestOverlay(),
  );

  useEffect(() => {
    return sceneBridge.subscribeOverlay(setSnap);
  }, []);

  const placed = useMemo(() => {
    if (!showCallouts || !snap || snap.width < 540) return [];

    // Compute exact unobstructed central canvas bounds matching CSS sidebar widths:
    // >1120px: left sidebar = 12 + 288 = 300px, right sidebar = 12 + 312 = 324px
    // 860..1120px: left = 12 + 256 = 268px, right = 12 + 276 = 288px
    // <=860px: left = 12 + 244 = 256px, right hidden
    let safeLeft: number;
    let safeRight: number;

    if (cleanMode) {
      safeLeft = 28;
      safeRight = snap.width - 28;
    } else if (snap.width > 1120) {
      safeLeft = 312;
      safeRight = snap.width - 336;
    } else if (snap.width > 860) {
      safeLeft = 280;
      safeRight = snap.width - 300;
    } else {
      safeLeft = 268;
      safeRight = snap.width - 20;
    }

    if (safeRight - safeLeft < 280) return [];

    // Keep labels compact single-line when central strip between sidebars is moderate (<660px)
    // so there is always generous clean breathing space around the 3D cell
    const effectiveLang = !cleanMode && safeRight - safeLeft < 600 ? 'en' : lang;

    return computeCalloutLayout(snap.callouts, effectiveLang, {
      safeLeft,
      safeRight,
      safeTop: cleanMode ? 64 : 82,
      safeBottom: snap.height - (cleanMode ? 96 : 112),
    });
  }, [cleanMode, lang, showCallouts, snap]);

  if (!showCallouts || !snap || placed.length === 0) return null;

  const isPaper = theme === 'paper';
  const strokeHalo = isPaper ? 'rgba(255,255,255,0.94)' : 'rgba(9,13,22,0.9)';
  const strokeInk = isPaper ? 'rgba(15,23,42,0.72)' : 'rgba(226,232,240,0.78)';
  const strokeActive = isPaper ? '#0284c7' : '#38bdf8';

  return (
    <svg
      className="callout-svg-overlay"
      width={snap.width}
      height={snap.height}
      viewBox={`0 0 ${snap.width} ${snap.height}`}
      aria-label="3D apparatus callout annotations"
    >
      {placed.map((item) => {
        const { callout, textX, labelY, shelfX, elbowX, elbowY } = item;
        const isActive = hoveredPart === callout.id || selectedPart === callout.id;
        const points = `${callout.screenX.toFixed(1)},${callout.screenY.toFixed(1)} ${elbowX.toFixed(1)},${elbowY.toFixed(1)} ${shelfX.toFixed(1)},${labelY.toFixed(1)}`;

        return (
          <g
            key={callout.id}
            className={`callout-group ${isActive ? 'is-active' : ''}`}
            onMouseEnter={() => setHoveredPart(callout.id)}
            onMouseLeave={() => setHoveredPart(null)}
            onClick={() =>
              setSelectedPart(selectedPart === callout.id ? null : callout.id)
            }
          >
            {/* Halo backdrop polyline */}
            <polyline
              points={points}
              fill="none"
              stroke={strokeHalo}
              strokeWidth={isActive ? 4.2 : 3.0}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Crisp engineering leader polyline */}
            <polyline
              points={points}
              fill="none"
              stroke={isActive ? strokeActive : strokeInk}
              strokeWidth={isActive ? 1.8 : 1.15}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Anchor node on 3D part */}
            <circle
              cx={callout.screenX}
              cy={callout.screenY}
              r={isActive ? 4.8 : 3.6}
              fill={strokeHalo}
            />
            <circle
              cx={callout.screenX}
              cy={callout.screenY}
              r={isActive ? 3.2 : 2.3}
              fill={isActive ? strokeActive : callout.accent}
            />

            {/* English Primary Label */}
            <text
              x={textX}
              y={item.secondaryText ? labelY - 2 : labelY + 4}
              textAnchor={item.textAnchor}
              className="callout-label-en"
            >
              {item.primaryText}
            </text>

            {/* Optional Chinese Secondary Label */}
            {item.secondaryText && (
              <text
                x={textX}
                y={labelY + 12}
                textAnchor={item.textAnchor}
                className="callout-label-zh"
              >
                {item.secondaryText}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
