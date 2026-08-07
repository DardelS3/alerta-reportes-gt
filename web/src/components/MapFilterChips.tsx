import { CRIME_TYPE_COLORS, CRIME_TYPE_LABELS, type CrimeType } from '../types';
import { CRIME_TYPE_ICON_PATHS } from '../lib/mdiIcons';
import { Icon } from './Icon';

const TYPES: CrimeType[] = ['asalto', 'robo_vehiculo', 'robo_moto', 'extorsion'];

type Props = {
  active: Set<CrimeType>;
  onToggle: (t: CrimeType) => void;
};

// Chips horizontales sobre el mapa. Click togglea el tipo: chip activo
// muestra color de marca + ícono blanco, inactivo es outline gris con ícono
// tinte. Espejo de mobile/src/components/MapFilterChips.tsx.
export function MapFilterChips({ active, onToggle }: Props) {
  return (
    <div className="filter-chips">
      {TYPES.map((t) => {
        const isActive = active.has(t);
        const tint = CRIME_TYPE_COLORS[t];
        return (
          <button
            key={t}
            type="button"
            className={`chip${isActive ? ' chip-active' : ''}`}
            style={isActive ? { backgroundColor: tint, borderColor: tint } : undefined}
            onClick={() => onToggle(t)}
            aria-pressed={isActive}
          >
            <Icon path={CRIME_TYPE_ICON_PATHS[t]} size={14} color={isActive ? '#fff' : tint} />
            <span style={{ color: isActive ? '#fff' : '#374151' }}>{CRIME_TYPE_LABELS[t]}</span>
          </button>
        );
      })}
    </div>
  );
}
