import { mdiShieldAlert, mdiIncognito, mdiAccountCheck, mdiMapMarkerRadius } from '@mdi/js';

import { Icon } from './Icon';

type Props = {
  variant: 'first-visit' | 'reopened';
  onClose: () => void;
};

const FEATURES = [
  {
    icon: mdiIncognito,
    title: 'Anónimo por diseño',
    body: 'Sin cuenta, sin nombre, sin teléfono. Nadie sabe quién reporta.',
  },
  {
    icon: mdiAccountCheck,
    title: 'Validación comunitaria',
    body: 'Los vecinos confirman o descartan cada reporte.',
  },
  {
    icon: mdiMapMarkerRadius,
    title: 'Mapa en vivo',
    body: 'Los reportes aparecen al instante y expiran solos.',
  },
];

// Contenido portado de mobile/src/app/welcome.tsx. Un solo componente para
// primera visita y para reabrir desde el menú "?" — variant solo cambia el
// label del botón principal.
export function WelcomeTutorial({ variant, onClose }: Props) {
  return (
    <div className="report-panel-backdrop" onClick={onClose}>
      <div
        className="report-panel tutorial-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Qué es Reportar Robos GT"
        onClick={(e) => e.stopPropagation()}
      >
        {variant === 'reopened' && (
          <button type="button" className="report-panel-close" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        )}

        <div className="tutorial-hero-icon">
          <Icon path={mdiShieldAlert} size={44} color="#fff" />
        </div>
        <h2 className="tutorial-title">Reportar Robos GT</h2>
        <p className="tutorial-tagline">
          El mapa en vivo de la inseguridad en Guatemala, hecho entre todos.
        </p>

        <ul className="tutorial-features">
          {FEATURES.map((f) => (
            <li key={f.title} className="tutorial-feature">
              <span className="tutorial-feature-icon">
                <Icon path={f.icon} size={22} color="#DC2626" />
              </span>
              <span className="about-step-text">
                <span className="about-step-title">{f.title}</span>
                <span className="about-step-body">{f.body}</span>
              </span>
            </li>
          ))}
        </ul>

        <button type="button" className="tutorial-cta" onClick={onClose}>
          {variant === 'first-visit' ? 'Empezar' : 'Cerrar'}
        </button>
      </div>
    </div>
  );
}
