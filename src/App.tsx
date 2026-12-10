import { useEffect } from 'react';
import { useDacStore } from './store/useDacStore';
import { DacCanvas } from './components/scene/DacCanvas';
import { HeaderBar } from './components/ui/HeaderBar';
import { LeftControls } from './components/ui/LeftControls';
import { RightDiagnostics } from './components/ui/RightDiagnostics';
import { CameraDock } from './components/ui/CameraDock';
import { CalloutOverlay } from './components/ui/CalloutOverlay';
import { ScaleBarOverlay } from './components/ui/ScaleBarOverlay';
import { ExportModal } from './components/ui/ExportModal';

export default function App() {
  const theme = useDacStore((s) => s.theme);
  const toggleCleanMode = useDacStore((s) => s.toggleCleanMode);
  const setExportModalOpen = useDacStore((s) => s.setExportModalOpen);
  const setSelectedPart = useDacStore((s) => s.setSelectedPart);

  // Sync theme attribute on document root for consistent scrollbars & system controls
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Global keyboard shortcuts: H = Clean Figure Mode, Escape = close modal / clear selection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        toggleCleanMode();
      } else if (e.key === 'Escape') {
        setExportModalOpen(false);
        setSelectedPart(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setExportModalOpen, setSelectedPart, toggleCleanMode]);

  return (
    <div className="studio-shell" data-theme={theme}>
      {/* Full-viewport 3D WebGL Studio Canvas */}
      <div className="viewport-stage">
        <DacCanvas />
        <CalloutOverlay />
        <ScaleBarOverlay />
      </div>

      {/* Publication Studio Chrome */}
      <HeaderBar />
      <LeftControls />
      <RightDiagnostics />
      <CameraDock />
      <ExportModal />
    </div>
  );
}
