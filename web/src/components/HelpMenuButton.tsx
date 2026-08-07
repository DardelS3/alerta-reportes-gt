import { useEffect, useRef, useState } from 'react';
import { mdiHelpCircleOutline } from '@mdi/js';

import { Icon } from './Icon';

type Props = {
  onOpenTutorial: () => void;
  onOpenHelp: () => void;
};

export function HelpMenuButton({ onOpenTutorial, onOpenHelp }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="help-menu-root" ref={rootRef}>
      <button
        type="button"
        className="map-control-button"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="Ayuda"
        aria-expanded={menuOpen}
        title="Ayuda"
      >
        <Icon path={mdiHelpCircleOutline} size={22} color="#374151" />
      </button>

      {menuOpen && (
        <div className="help-menu">
          <button
            type="button"
            className="help-menu-item"
            onClick={() => {
              setMenuOpen(false);
              onOpenTutorial();
            }}
          >
            Cómo funciona
          </button>
          <button
            type="button"
            className="help-menu-item"
            onClick={() => {
              setMenuOpen(false);
              onOpenHelp();
            }}
          >
            Ayuda
          </button>
        </div>
      )}
    </div>
  );
}
