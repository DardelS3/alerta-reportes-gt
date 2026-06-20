import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { CRIME_TYPE_COLORS, CRIME_TYPE_ICONS, type CrimeType } from '../types';

type Props = {
  crimeType: CrimeType;
  size?: number;
};

// Pin circular: markers del mapa y avisos (ej. alerta de reporte nuevo).
// OJO: nada de elevation/shadow acá — en Android el marker se rasteriza a
// bitmap y la elevación puede hacer que el view entero no se dibuje.
export function CrimePin({ crimeType, size = 36 }: Props) {
  const iconSize = Math.round(size * 0.55);
  return (
    <View
      style={[
        styles.pin,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: CRIME_TYPE_COLORS[crimeType],
        },
      ]}
    >
      <MaterialCommunityIcons
        name={CRIME_TYPE_ICONS[crimeType]}
        size={iconSize}
        color="#fff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pin: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
});
