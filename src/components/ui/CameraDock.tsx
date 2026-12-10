import { useDacStore } from '../../store/useDacStore';
import {
  CAMERA_PRESET_ORDER,
  CAMERA_PRESETS,
} from '../../geometry/dimensions';

/**
 * Floating bottom camera & figure toolbar.
 * Camera preset selection is strictly mutually exclusive (only one active pill at any time).
 */
export function CameraDock() {
  const cameraPreset = useDacStore((s) => s.cameraPreset);
  const applyCameraPreset = useDacStore((s) => s.applyCameraPreset);
  const showCallouts = useDacStore((s) => s.showCallouts);
  const setShowCallouts = useDacStore((s) => s.setShowCallouts);
  const showScaleBar = useDacStore((s) => s.showScaleBar);
  const setShowScaleBar = useDacStore((s) => s.setShowScaleBar);
  const autoRotate = useDacStore((s) => s.autoRotate);
  const setAutoRotate = useDacStore((s) => s.setAutoRotate);
  const lang = useDacStore((s) => s.lang);
  const cleanMode = useDacStore((s) => s.cleanMode);

  return (
    <div className={`camera-dock ${cleanMode ? 'is-clean' : ''}`} role="toolbar" aria-label="Camera Presets">
      <div className="dock-group" role="radiogroup" aria-label="Camera Views">
        {CAMERA_PRESET_ORDER.map((id) => {
          const cfg = CAMERA_PRESETS[id];
          const active = cameraPreset === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`dock-btn dock-preset-btn ${active ? 'is-active' : ''}`}
              onClick={(e) => {
                applyCameraPreset(id);
                e.currentTarget.blur();
              }}
              title={`${cfg.labelEn} · ${cfg.labelZh}`}
            >
              {cfg.labelEn}
            </button>
          );
        })}
      </div>

      <span className="dock-sep" aria-hidden="true" />

      <div className="dock-group">
        <button
          type="button"
          className={`dock-btn dock-toggle-btn ${showCallouts ? 'is-toggle-on' : ''}`}
          onClick={(e) => {
            setShowCallouts(!showCallouts);
            e.currentTarget.blur();
          }}
          title="Toggle 3D->2D Leader-Line Callouts"
        >
          <span className="toggle-pip" />
          {lang === 'bilingual' ? 'Labels 标注' : 'Labels'}
        </button>

        <button
          type="button"
          className={`dock-btn dock-toggle-btn ${showScaleBar ? 'is-toggle-on' : ''}`}
          onClick={(e) => {
            setShowScaleBar(!showScaleBar);
            e.currentTarget.blur();
          }}
          title="Toggle Calibrated Scale Bar"
        >
          <span className="toggle-pip" />
          {lang === 'bilingual' ? 'Scale 比例尺' : 'Scale'}
        </button>

        <button
          type="button"
          className={`dock-btn dock-toggle-btn ${autoRotate ? 'is-toggle-on' : ''}`}
          onClick={(e) => {
            setAutoRotate(!autoRotate);
            e.currentTarget.blur();
          }}
          title="Toggle gentle turntable rotation"
        >
          <span className="toggle-pip" />
          Turntable
        </button>
      </div>
    </div>
  );
}
