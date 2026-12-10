import { useDacStore } from '../../store/useDacStore';

const SUITE_LINKS = [
  {
    id: 'dac',
    label: 'DAC',
    href: 'https://louco999.github.io/diamond-anvil-cell/',
    active: true,
  },
  {
    id: 'walker',
    label: 'Walker 6-8',
    href: 'https://louco999.github.io/walker-multi-anvil/',
    active: false,
  },
  {
    id: 'crystals',
    label: 'Crystals',
    href: 'https://louco999.github.io/crystal-structures/',
    active: false,
  },
  {
    id: 'vlab-ma',
    label: '大压机仿真',
    href: 'https://louco999.github.io/multi-anvil-vlab/',
    active: false,
  },
  {
    id: 'vlab-sxrd',
    label: '同步辐射仿真',
    href: 'https://louco999.github.io/synchrotron-xrd-vlab/',
    active: false,
  },
] as const;

export function HeaderBar() {
  const theme = useDacStore((s) => s.theme);
  const toggleTheme = useDacStore((s) => s.toggleTheme);
  const lang = useDacStore((s) => s.lang);
  const toggleLang = useDacStore((s) => s.toggleLang);
  const cleanMode = useDacStore((s) => s.cleanMode);
  const toggleCleanMode = useDacStore((s) => s.toggleCleanMode);
  const cameraProjection = useDacStore((s) => s.cameraProjection);
  const toggleCameraProjection = useDacStore((s) => s.toggleCameraProjection);
  const setExportModalOpen = useDacStore((s) => s.setExportModalOpen);

  if (cleanMode) {
    return (
      <div className="clean-corner-actions">
        <button
          type="button"
          className="chip-btn"
          onClick={toggleCleanMode}
          title="Exit Clean Figure Mode (H)"
        >
          {lang === 'bilingual' ? 'Show UI (H) 展开界面' : 'Show UI (H)'}
        </button>
        <button
          type="button"
          className="chip-btn chip-btn-primary"
          onClick={() => setExportModalOpen(true)}
        >
          Export 4K PNG
        </button>
      </div>
    );
  }

  return (
    <header className="studio-header">
      <div className="header-left">
        {/* Brand Title */}
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <polygon
                points="12,2 21,9 15,12 9,12 3,9"
                stroke="currentColor"
                strokeWidth="1.7"
                fill="currentColor"
                fillOpacity="0.16"
              />
              <polygon
                points="12,22 21,15 15,12 9,12 3,15"
                stroke="currentColor"
                strokeWidth="1.7"
                fill="currentColor"
                fillOpacity="0.08"
              />
              <line x1="9" y1="12" x2="15" y2="12" stroke="#e11d48" strokeWidth="2.2" />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-title">
              Symmetric LH-DAC Studio
            </span>
            <span className="brand-sub">
              {lang === 'bilingual'
                ? '激光加温金刚石对顶砧 · 同步辐射原位衍射'
                : 'Laser-Heated Diamond Anvil Cell · Synchrotron XRD'}
            </span>
          </div>
        </div>

        {/* Unified Suite Cross-Nav Bar */}
        <nav className="suite-nav" aria-label="High-Pressure Apparatus Suite">
          {SUITE_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.href}
              className={`suite-link ${link.active ? 'is-active' : ''}`}
              aria-current={link.active ? 'page' : undefined}
              target={link.active ? undefined : '_blank'}
              rel={link.active ? undefined : 'noreferrer'}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>

      {/* Right Studio Action Pills */}
      <div className="header-right">
        <button
          type="button"
          className="hdr-btn"
          onClick={toggleTheme}
          title="Switch Paper White / Dark Studio Theme"
        >
          <span className={`theme-dot ${theme === 'paper' ? 'dot-paper' : 'dot-dark'}`} />
          {theme === 'paper' ? 'Paper 白底' : 'Dark 暗黑'}
        </button>

        <button
          type="button"
          className="hdr-btn"
          onClick={toggleLang}
          title="Switch English-only or Bilingual labels"
        >
          {lang === 'en' ? 'EN' : '中英'}
        </button>

        <button
          type="button"
          className="hdr-btn"
          onClick={toggleCameraProjection}
          title="Toggle Perspective / Orthographic camera projection"
        >
          {cameraProjection === 'orthographic' ? 'Ortho' : 'Persp'}
        </button>

        <button
          type="button"
          className="hdr-btn"
          onClick={toggleCleanMode}
          title="Clean Figure Mode (Shortcut: H)"
        >
          {lang === 'bilingual' ? 'Clean 净图 (H)' : 'Clean (H)'}
        </button>

        <button
          type="button"
          className="hdr-btn hdr-btn-primary"
          onClick={() => setExportModalOpen(true)}
        >
          Export 4K PNG
        </button>
      </div>
    </header>
  );
}
