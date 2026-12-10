import { useEffect, useState } from 'react';
import { useDacStore } from '../../store/useDacStore';
import type { SceneOverlaySnapshot } from '../../types/dac';
import { sceneBridge } from '../../utils/sceneBridge';

/**
 * Mathematically calibrated live physical scale bar computed directly
 * from the active camera projection matrix at target depth (1 u = 10 mm).
 */
export function ScaleBarOverlay() {
  const showScaleBar = useDacStore((s) => s.showScaleBar);
  const cleanMode = useDacStore((s) => s.cleanMode);
  const cameraProjection = useDacStore((s) => s.cameraProjection);
  const [snap, setSnap] = useState<SceneOverlaySnapshot | null>(() =>
    sceneBridge.getLatestOverlay(),
  );

  useEffect(() => {
    return sceneBridge.subscribeOverlay(setSnap);
  }, []);

  if (!showScaleBar || !snap) return null;

  const { barPx, label } = snap.scaleBar;

  return (
    <div
      className={`scale-bar-widget ${cleanMode ? 'is-clean' : ''}`}
      title="True physical scale calibrated from active camera projection (1 world unit = 10 mm)"
    >
      <div className="scale-bar-header">
        <span className="scale-bar-value">{label}</span>
        <span className="scale-bar-proj">
          {cameraProjection === 'orthographic' ? 'ORTHO' : 'PERSP'}
        </span>
      </div>
      <div className="scale-bar-rule" style={{ width: `${Math.round(barPx)}px` }}>
        <span className="scale-tick scale-tick-l" />
        <span className="scale-tick scale-tick-m" />
        <span className="scale-tick scale-tick-r" />
      </div>
    </div>
  );
}
