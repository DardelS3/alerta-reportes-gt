import { mdiShield, mdiFireTruck, mdiMedicalBag, mdiCompass, mdiPhone } from '@mdi/js';

import { Icon } from './Icon';

// Portado de mobile/src/app/(drawer)/emergencias.tsx.
const ENTRIES = [
  {
    name: 'PNC',
    number: '110',
    description: 'Policía Nacional Civil',
    icon: mdiShield,
    color: '#1D4ED8',
  },
  {
    name: 'Bomberos Voluntarios',
    number: '122',
    description: 'Emergencias médicas y rescate',
    icon: mdiFireTruck,
    color: '#DC2626',
  },
  {
    name: 'Bomberos Municipales',
    number: '123',
    description: 'Emergencias y siniestros',
    icon: mdiFireTruck,
    color: '#EA580C',
  },
  {
    name: 'Cruz Roja',
    number: '125',
    description: 'Asistencia médica',
    icon: mdiMedicalBag,
    color: '#B91C1C',
  },
  {
    name: 'Asistencia Turística',
    number: '1500',
    description: 'PROATUR — apoyo a turistas',
    icon: mdiCompass,
    color: '#059669',
  },
];

export function EmergencyContacts() {
  return (
    <section className="help-section">
      <h3 className="help-section-title">Emergencias</h3>
      <p className="help-section-intro">
        Hacé click en un servicio para marcar. En una emergencia real, llamá primero — luego podés
        reportar el incidente en el mapa.
      </p>
      <ul className="emergency-list">
        {ENTRIES.map((e) => (
          <li key={e.number}>
            <a className="emergency-card" href={`tel:${e.number}`}>
              <span className="emergency-icon-wrap" style={{ backgroundColor: e.color }}>
                <Icon path={e.icon} size={20} color="#fff" />
              </span>
              <span className="emergency-text">
                <span className="emergency-name">
                  {e.name} · {e.number}
                </span>
                <span className="emergency-description">{e.description}</span>
              </span>
              <Icon path={mdiPhone} size={18} color="#9ca3af" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
