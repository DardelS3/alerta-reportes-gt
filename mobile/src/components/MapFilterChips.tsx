import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
  CRIME_TYPE_COLORS,
  CRIME_TYPE_ICONS,
  CRIME_TYPE_LABELS,
  type CrimeType,
} from '../types';

const TYPES: CrimeType[] = [
  'asalto',
  'robo_vehiculo',
  'robo_moto',
  'extorsion',
];

type Props = {
  active: Set<CrimeType>;
  onToggle: (t: CrimeType) => void;
};

// Chips horizontales sobre el mapa. Tap toggle el tipo: chip activo muestra
// color de marca + ícono blanco, inactivo es outline gris con ícono tinte.
export function MapFilterChips({ active, onToggle }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {TYPES.map((t) => {
        const isActive = active.has(t);
        const tint = CRIME_TYPE_COLORS[t];
        return (
          <Pressable
            key={t}
            onPress={() => onToggle(t)}
            accessibilityLabel={`Filtro ${CRIME_TYPE_LABELS[t]}`}
            accessibilityState={{ selected: isActive }}
            hitSlop={4}
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.chip,
                  isActive
                    ? { backgroundColor: tint, borderColor: tint }
                    : styles.chipInactive,
                  pressed && styles.chipPressed,
                ]}
              >
                <MaterialCommunityIcons
                  name={CRIME_TYPE_ICONS[t]}
                  size={14}
                  color={isActive ? '#fff' : tint}
                />
                <Text
                  style={[
                    styles.label,
                    { color: isActive ? '#fff' : '#374151' },
                  ]}
                >
                  {CRIME_TYPE_LABELS[t]}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  chipInactive: {
    backgroundColor: '#fff',
    borderColor: '#E5E7EB',
  },
  chipPressed: { opacity: 0.8 },
  label: { fontSize: 12, fontWeight: '600' },
});
