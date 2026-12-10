import { useState } from 'react';
import { useDacStore } from '../../store/useDacStore';
import { exportPublicationFigure } from '../../utils/exportFigure';
import { sceneBridge } from '../../utils/sceneBridge';
import type { ExportFigureOptions } from '../../types/dac';

export function ExportModal() {
  const open = useDacStore((s) => s.exportModalOpen);
  const setOpen = useDacStore((s) => s.setExportModalOpen);
  const lang = useDacStore((s) => s.lang);
  const showCallouts = useDacStore((s) => s.showCallouts);
  const showScaleBar = useDacStore((s) => s.showScaleBar);

  const [scale, setScale] = useState<2 | 4>(4);
  const [background, setBackground] = useState<ExportFigureOptions['background']>('paper');
  const [includeCallouts, setIncludeCallouts] = useState(showCallouts);
  const [includeScaleBar, setIncludeScaleBar] = useState(showScaleBar);
  const [includeCaption, setIncludeCaption] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!open) return null;

  const snap = sceneBridge.getLatestOverlay();
  const baseW = snap?.width ?? 1280;
  const baseH = snap?.height ?? 720;
  const effScale = Math.min(scale, 4096 / Math.max(1, baseW), 4096 / Math.max(1, baseH));
  const estW = Math.round(baseW * effScale);
  const estH = Math.round(baseH * effScale);

  const handleExport = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await exportPublicationFigure({
        scale,
        background,
        includeCallouts,
        includeScaleBar,
        includeCaption,
      });
      setStatusMsg(`Saved ${res.filename} (${res.width}×${res.height} px)`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Export High-Resolution Figure"
      onClick={() => !busy && setOpen(false)}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>
              Export Publication Figure
              {lang === 'bilingual' && <span className="zh-sub"> 导出高清科研图</span>}
            </h2>
            <p className="modal-sub">
              Vector-sharp callouts & calibrated scale bar composited at 300-DPI print resolution.
            </p>
          </div>
          <button
            type="button"
            className="mini-action"
            onClick={() => setOpen(false)}
            disabled={busy}
          >
            ×
          </button>
        </div>

        <div className="modal-body">
          {/* Resolution Scale */}
          <div className="field-block">
            <span className="field-label">Resolution / DPI Scale</span>
            <div className="seg-group seg-group-2">
              <button
                type="button"
                className={`seg-btn ${scale === 2 ? 'is-active' : ''}`}
                onClick={() => setScale(2)}
              >
                2× High-Res (2K)
              </button>
              <button
                type="button"
                className={`seg-btn ${scale === 4 ? 'is-active' : ''}`}
                onClick={() => setScale(4)}
              >
                4× Journal Print (4K / 300 DPI)
              </button>
            </div>
            <div className="export-dim-note">
              Output dimensions: <strong>{estW} × {estH} px</strong> PNG
            </div>
          </div>

          {/* Background Choice */}
          <div className="field-block">
            <span className="field-label">Canvas Background</span>
            <div className="seg-group seg-group-3">
              <button
                type="button"
                className={`seg-btn ${background === 'paper' ? 'is-active' : ''}`}
                onClick={() => setBackground('paper')}
              >
                Paper White
              </button>
              <button
                type="button"
                className={`seg-btn ${background === 'transparent' ? 'is-active' : ''}`}
                onClick={() => setBackground('transparent')}
              >
                Transparent
              </button>
              <button
                type="button"
                className={`seg-btn ${background === 'current' ? 'is-active' : ''}`}
                onClick={() => setBackground('current')}
              >
                Current Theme
              </button>
            </div>
          </div>

          {/* Baked Vector Overlays */}
          <div className="field-block">
            <span className="field-label">Bake Vector Overlays into PNG</span>
            <label className="check-row">
              <input
                type="checkbox"
                checked={includeCallouts}
                onChange={(e) => setIncludeCallouts(e.target.checked)}
              />
              <span>Leader-Line Callout Annotations ({lang === 'bilingual' ? 'EN + 中文' : 'EN only'})</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={includeScaleBar}
                onChange={(e) => setIncludeScaleBar(e.target.checked)}
              />
              <span>Calibrated Physical Scale Bar (mm / µm)</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={includeCaption}
                onChange={(e) => setIncludeCaption(e.target.checked)}
              />
              <span>P–T & Anvil Specification Badge</span>
            </label>
          </div>

          {statusMsg && <div className="export-status">{statusMsg}</div>}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="hdr-btn"
            onClick={() => setOpen(false)}
            disabled={busy}
          >
            Close
          </button>
          <button
            type="button"
            className="hdr-btn hdr-btn-primary"
            onClick={handleExport}
            disabled={busy}
          >
            {busy ? 'Rendering 4K Frame…' : `Download ${estW}×${estH} PNG`}
          </button>
        </div>
      </div>
    </div>
  );
}
