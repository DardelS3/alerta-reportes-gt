import { CRIME_TYPE_COLORS, type CrimeType } from '../types';
import { CRIME_TYPE_ICON_PATHS } from '../lib/mdiIcons';
import { Icon } from './Icon';

type Props = {
  crimeType: CrimeType;
  size?: number;
};

// Pin circular: markers del mapa y el toast de "nuevo reporte". Espejo
// visual de mobile/src/components/CrimePin.tsx.
export function CrimePin({ crimeType, size = 36 }: Props) {
  const iconSize = Math.round(size * 0.55);
  return (
    <div
      className="crime-pin"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: CRIME_TYPE_COLORS[crimeType],
      }}
    >
      <Icon path={CRIME_TYPE_ICON_PATHS[crimeType]} size={iconSize} color="#fff" />
    </div>
  );
}
