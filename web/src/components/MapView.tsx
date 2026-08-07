import { useCallback, useRef } from 'react';
import { GoogleMap, OverlayView, useJsApiLoader } from '@react-google-maps/api';

import { GOOGLE_MAPS_API_KEY } from '../lib/config';
import { GUATEMALA_CITY, DEFAULT_ZOOM } from '../lib/mapDefaults';
import { CrimePin } from './CrimePin';
import type { MapRegion } from '../hooks/useNearbyReports';
import type { CrimeType, NearbyReport } from '../types';

const containerStyle: React.CSSProperties = { width: '100%', height: '100%' };

const mapOptions: google.maps.MapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  clickableIcons: false,
};

type Props = {
  reports: NearbyReport[];
  activeTypes: Set<CrimeType>;
  onIdleRegion: (region: MapRegion) => void;
  onSelectReport: (id: string) => void;
  mapRef: React.RefObject<google.maps.Map | null>;
};

function boundsToRegion(map: google.maps.Map): MapRegion | null {
  const center = map.getCenter();
  const bounds = map.getBounds();
  if (!center || !bounds) return null;
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();
  return {
    latitude: center.lat(),
    longitude: center.lng(),
    latitudeDelta: Math.abs(ne.lat() - sw.lat()),
    longitudeDelta: Math.abs(ne.lng() - sw.lng()),
  };
}

export function MapView({ reports, activeTypes, onIdleRegion, onSelectReport, mapRef }: Props) {
  const { isLoaded } = useJsApiLoader({
    id: 'reportar-robos-gt-map',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });

  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  const onLoad = useCallback(
    (map: google.maps.Map) => {
      mapRef.current = map;

      // El mapa no detecta por sí solo un resize de su contenedor flex (ej.
      // al abrir/cerrar el sidebar) — sin esto los panes quedan
      // desalineados/recortados hasta el próximo pan/zoom manual.
      const observer = new ResizeObserver(() => {
        const center = map.getCenter();
        google.maps.event.trigger(map, 'resize');
        // El resize por sí solo recentra el mapa a la esquina si no se restaura.
        if (center) map.setCenter(center);
      });
      observer.observe(map.getDiv());
      resizeObserverRef.current = observer;
    },
    [mapRef]
  );

  const onUnmount = useCallback(() => {
    resizeObserverRef.current?.disconnect();
    resizeObserverRef.current = null;
    mapRef.current = null;
  }, [mapRef]);

  const handleIdle = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const region = boundsToRegion(map);
    if (region) onIdleRegion(region);
  }, [mapRef, onIdleRegion]);

  if (!isLoaded) return null;

  const visibleReports = reports.filter((r) => activeTypes.has(r.crimeType));

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={GUATEMALA_CITY}
      zoom={DEFAULT_ZOOM}
      onLoad={onLoad}
      onUnmount={onUnmount}
      onIdle={handleIdle}
      options={mapOptions}
    >
      {visibleReports.map((r) => (
        <OverlayView
          key={r.id}
          position={{ lat: r.latitude, lng: r.longitude }}
          mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
          getPixelPositionOffset={(width, height) => ({ x: -width / 2, y: -height / 2 })}
        >
          <div
            role="button"
            tabIndex={0}
            className="crime-pin-hitbox"
            onClick={() => onSelectReport(r.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSelectReport(r.id);
            }}
            aria-label={r.title}
          >
            <CrimePin crimeType={r.crimeType} />
          </div>
        </OverlayView>
      ))}
    </GoogleMap>
  );
}
