import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Marker } from 'react-native-maps';

import { CrimePin } from './CrimePin';
import type { NearbyReport } from '../types';

type Props = {
  report: NearbyReport;
  onPress: () => void;
};

// En Android, react-native-maps rasteriza los markers custom a bitmap. Con
// tracksViewChanges={false} fijo, la captura puede ocurrir antes del primer
// paint del view (carrera con el font de íconos) → el marker queda invisible
// pero sigue siendo clickeable. Dejamos el tracking activo hasta que el pin
// reporta su layout (+ un margen para el paint del glyph) y recién entonces
// congelamos. Congelar sigue siendo necesario: con tracking permanente,
// decenas de markers re-rasterizando en cada frame arruinan el mapa.
export function ReportMarker({ report, onPress }: Props) {
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  const frozen = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function freezeSoon(delayMs: number) {
    if (frozen.current) return;
    frozen.current = true;
    timer.current = setTimeout(() => setTracksViewChanges(false), delayMs);
  }

  useEffect(() => {
    // Respaldo por si onLayout nunca dispara.
    const fallback = setTimeout(() => freezeSoon(0), 1500);
    return () => {
      clearTimeout(fallback);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <Marker
      coordinate={{ latitude: report.latitude, longitude: report.longitude }}
      onPress={onPress}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
    >
      <View onLayout={() => freezeSoon(300)}>
        <CrimePin crimeType={report.crimeType} />
      </View>
    </Marker>
  );
}
