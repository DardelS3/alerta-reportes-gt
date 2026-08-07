import { CRIME_TYPE_COLORS, CRIME_TYPE_LABELS, type CrimeType } from '../types';
import { CRIME_TYPE_ICON_PATHS } from '../lib/mdiIcons';
import { Icon } from './Icon';

type Props = {
  crimeType: CrimeType;
};

// Pill horizontal con ícono + label. Espejo de
// mobile/src/components/CrimeBadge.tsx.
export function CrimeBadge({ crimeType }: Props) {
  return (
    <div className="crime-badge" style={{ backgroundColor: CRIME_TYPE_COLORS[crimeType] }}>
      <Icon path={CRIME_TYPE_ICON_PATHS[crimeType]} size={16} color="#fff" />
      <span>{CRIME_TYPE_LABELS[crimeType]}</span>
    </div>
  );
}
