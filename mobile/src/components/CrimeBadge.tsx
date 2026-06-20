import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import {
  CRIME_TYPE_COLORS,
  CRIME_TYPE_ICONS,
  CRIME_TYPE_LABELS,
  type CrimeType,
} from '../types';

type Props = {
  crimeType: CrimeType;
  size?: 'sm' | 'md';
};

// Pill horizontal con ícono + label. Usado en headers de pantallas
// (detalle, paso 2 del formulario) donde el contexto pide algo más sutil
// que el pin circular del mapa.
export function CrimeBadge({ crimeType, size = 'md' }: Props) {
  const isSmall = size === 'sm';
  return (
    <View
      style={[
        styles.badge,
        isSmall && styles.badgeSmall,
        { backgroundColor: CRIME_TYPE_COLORS[crimeType] },
      ]}
    >
      <MaterialCommunityIcons
        name={CRIME_TYPE_ICONS[crimeType]}
        size={isSmall ? 14 : 16}
        color="#fff"
      />
      <Text style={[styles.text, isSmall && styles.textSmall]}>
        {CRIME_TYPE_LABELS[crimeType]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 6,
  },
  badgeSmall: { paddingHorizontal: 10, paddingVertical: 4 },
  text: { color: '#fff', fontWeight: '600', fontSize: 14 },
  textSmall: { fontSize: 12 },
});
