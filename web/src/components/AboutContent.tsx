import {
  mdiMapMarkerPlus,
  mdiAccountGroup,
  mdiMapMarkerRadius,
  mdiClockOutline,
  mdiIncognito,
  mdiShieldCheckOutline,
  mdiHandHeartOutline,
} from '@mdi/js';

import { Icon } from './Icon';

const HOW_IT_WORKS = [
  {
    icon: mdiMapMarkerPlus,
    title: 'Reportá lo que ves',
    body: 'Marcás el tipo de incidente y tu ubicación. No pedimos nombre, teléfono ni cuenta — solo un identificador anónimo del dispositivo.',
  },
  {
    icon: mdiAccountGroup,
    title: 'La comunidad valida',
    body: 'Otros usuarios cercanos confirman o descartan el reporte. Si suficientes vecinos lo marcan como falso, se retira solo.',
  },
  {
    icon: mdiMapMarkerRadius,
    title: 'Aparece en el mapa en vivo',
    body: 'Los reportes validados se ven al instante en el mapa, con un radio de alcance según el tipo de delito.',
  },
  {
    icon: mdiClockOutline,
    title: 'Expira automáticamente',
    body: 'Cada reporte tiene un tiempo de vida limitado (horas, no días) para que el mapa refleje el riesgo actual, no el histórico.',
  },
];

const PRINCIPLES = [
  {
    icon: mdiIncognito,
    title: 'Anónimo por diseño',
    body: 'No hay registro de usuarios. Nadie —ni nosotros— puede saber quién envió un reporte.',
  },
  {
    icon: mdiShieldCheckOutline,
    title: 'Dato efímero',
    body: 'La información en vivo se borra sola. Solo queda un histórico anonimizado, sin datos que identifiquen al dispositivo.',
  },
  {
    icon: mdiHandHeartOutline,
    title: 'Complemento, no reemplazo',
    body: 'ReportaGT no sustituye a la PNC ni a los servicios de emergencia. En una emergencia real, llamá primero.',
  },
];

// Portado de mobile/src/app/(drawer)/acerca.tsx.
export function AboutContent() {
  return (
    <section className="help-section">
      <h3 className="help-section-title">¿Por qué existe?</h3>
      <p className="help-section-body">
        En Guatemala no existe una app local que centralice, en tiempo real, lo que la gente ve y
        vive en su colonia o ruta diaria. Las redes de vecinos comparten esta información por
        WhatsApp o Facebook, pero se pierde rápido y no llega a quien más la necesita en el
        momento.
      </p>
      <p className="help-section-body">
        ReportaGT nace para llenar ese vacío: un lugar único, anónimo y gratuito donde cualquier
        persona puede avisar y enterarse de lo que está pasando cerca, sin exponerse.
      </p>

      <h3 className="help-section-title">¿Cuál es la meta?</h3>
      <p className="help-section-body">
        Ayudarte a tomar mejores decisiones sobre tu seguridad —evitar una calle, salir antes,
        avisarle a alguien— con información reciente y verificada por la propia comunidad. A largo
        plazo, construir un mapa colectivo de la inseguridad que sirva como referencia real, hecho
        por quienes viven el país día a día.
      </p>

      <h3 className="help-section-title">Cómo funciona</h3>
      <ul className="about-steps">
        {HOW_IT_WORKS.map((s) => (
          <li key={s.title} className="about-step">
            <Icon path={s.icon} size={22} color="#DC2626" />
            <span className="about-step-text">
              <span className="about-step-title">{s.title}</span>
              <span className="about-step-body">{s.body}</span>
            </span>
          </li>
        ))}
      </ul>

      <h3 className="help-section-title">Nuestros principios</h3>
      <ul className="about-steps">
        {PRINCIPLES.map((p) => (
          <li key={p.title} className="about-step">
            <Icon path={p.icon} size={22} color="#DC2626" />
            <span className="about-step-text">
              <span className="about-step-title">{p.title}</span>
              <span className="about-step-body">{p.body}</span>
            </span>
          </li>
        ))}
      </ul>

      <p className="about-disclaimer">
        ReportaGT es un proyecto independiente, sin fines de lucro y sin afiliación con ninguna
        institución de gobierno o seguridad.
      </p>
    </section>
  );
}
