import { mdiCrosshairsGps } from '@mdi/js';

import { Icon } from './Icon';
import { GUATEMALA_CITY, DEFAULT_ZOOM } from '../lib/mapDefaults';

type Props = {
  mapRef: React.RefObject<google.maps.Map | null>;
};

export function RecenterControl({ mapRef }: Props) {
  function recenter() {
    const map = mapRef.current;
    if (!map) return;
    map.panTo(GUATEMALA_CITY);
    map.setZoom(DEFAULT_ZOOM);
  }

  return (
    <button
      type="button"
      className="map-control-button"
      onClick={recenter}
      aria-label="Centrar en Ciudad de Guatemala"
      title="Centrar en Ciudad de Guatemala"
    >
      <Icon path={mdiCrosshairsGps} size={20} color="#374151" />
    </button>
  );
}
