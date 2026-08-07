import { EmergencyContacts } from './EmergencyContacts';
import { AboutContent } from './AboutContent';

type Props = {
  onClose: () => void;
};

export function HelpPanel({ onClose }: Props) {
  return (
    <div className="report-panel-backdrop" onClick={onClose}>
      <div
        className="report-panel help-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Ayuda"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="report-panel-close" onClick={onClose} aria-label="Cerrar">
          ×
        </button>
        <h2 className="report-panel-title">Ayuda</h2>
        <EmergencyContacts />
        <AboutContent />
      </div>
    </div>
  );
}
