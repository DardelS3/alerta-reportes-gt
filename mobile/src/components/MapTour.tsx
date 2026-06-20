import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
  CRIME_TYPE_COLORS,
  CRIME_TYPE_ICONS,
  CRIME_TYPE_LABELS,
  type CrimeType,
} from '../types';

// Posiciones de los controles flotantes del mapa. La pantalla del mapa y las
// réplicas resaltadas del tour usan estas mismas constantes: si se mueve un
// botón, el recorrido lo sigue.
export const MAP_UI = {
  fab: { right: 20, bottom: 32, size: 64 },
  controls: { right: 20, bottom: 112, buttonSize: 44, gap: 12 },
} as const;

const CRIME_TYPES: CrimeType[] = [
  'asalto',
  'robo_vehiculo',
  'robo_moto',
  'extorsion',
];

type Step = {
  key: 'pins' | 'fab' | 'controls';
  title: string;
  body: string;
};

const STEPS: Step[] = [
  {
    key: 'pins',
    title: 'El mapa en vivo',
    body: 'Cada pin es un incidente reportado por la comunidad. Tocá uno para ver el detalle y confirmar si fue real o marcarlo como falso.',
  },
  {
    key: 'fab',
    title: 'Reportá en segundos',
    body: '¿Viste o sufriste un incidente? Tocá el botón + y contanos qué pasó. Siempre anónimo.',
  },
  {
    key: 'controls',
    title: 'Ubicate en el mapa',
    body: 'Con estos botones centrás el mapa en tu ubicación o volvés a apuntar al norte.',
  },
];

// Recorrido inicial sobre el mapa: overlay oscuro + réplica resaltada del
// control que se está explicando. Se muestra una sola vez (flag map_tour_v1).
export function MapTour({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;

  function advance() {
    if (isLast) {
      onDone();
    } else {
      setIndex(index + 1);
    }
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Tocar cualquier parte del overlay también avanza. */}
      <Pressable style={styles.overlay} onPress={advance} />

      {step.key === 'fab' && (
        <View style={styles.fabHighlight} pointerEvents="none">
          <Text style={styles.fabIcon}>+</Text>
        </View>
      )}

      {step.key === 'controls' && (
        <View style={styles.controlsHighlight} pointerEvents="none">
          <View style={styles.controlButton}>
            <MaterialCommunityIcons name="compass" size={22} color="#374151" />
          </View>
          <View style={styles.controlButton}>
            <MaterialCommunityIcons
              name="crosshairs-gps"
              size={22}
              color="#374151"
            />
          </View>
        </View>
      )}

      <View style={styles.card} pointerEvents="box-none">
        <Text style={styles.title}>{step.title}</Text>
        <Text style={styles.body}>{step.body}</Text>

        {step.key === 'pins' && (
          <View style={styles.legend}>
            {CRIME_TYPES.map((t) => (
              <View key={t} style={styles.legendRow}>
                <View
                  style={[
                    styles.legendPin,
                    { backgroundColor: CRIME_TYPE_COLORS[t] },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={CRIME_TYPE_ICONS[t]}
                    size={14}
                    color="#fff"
                  />
                </View>
                <Text style={styles.legendLabel}>{CRIME_TYPE_LABELS[t]}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.dots}>
            {STEPS.map((s, i) => (
              <View
                key={s.key}
                style={[styles.dot, i === index && styles.dotActive]}
              />
            ))}
          </View>
          <View style={styles.actions}>
            {!isLast && (
              <Pressable onPress={onDone} hitSlop={8}>
                <Text style={styles.skipText}>Saltar</Text>
              </Pressable>
            )}
            <Pressable
              style={({ pressed }) => [
                styles.nextButton,
                pressed && styles.nextButtonPressed,
              ]}
              onPress={advance}
              accessibilityLabel={
                isLast ? 'Terminar recorrido' : 'Siguiente paso del recorrido'
              }
            >
              <Text style={styles.nextText}>
                {isLast ? '¡Listo!' : 'Siguiente'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
  },
  // Réplicas visuales de los controles reales, en sus posiciones exactas,
  // dibujadas encima del overlay para que "brillen" sobre el fondo oscuro.
  fabHighlight: {
    position: 'absolute',
    right: MAP_UI.fab.right,
    bottom: MAP_UI.fab.bottom,
    width: MAP_UI.fab.size,
    height: MAP_UI.fab.size,
    borderRadius: MAP_UI.fab.size / 2,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  fabIcon: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '600',
    lineHeight: 36,
  },
  controlsHighlight: {
    position: 'absolute',
    right: MAP_UI.controls.right,
    bottom: MAP_UI.controls.bottom,
    gap: MAP_UI.controls.gap,
    padding: 4,
    margin: -4,
    borderRadius: (MAP_UI.controls.buttonSize + 8) / 2,
  },
  controlButton: {
    width: MAP_UI.controls.buttonSize,
    height: MAP_UI.controls.buttonSize,
    borderRadius: MAP_UI.controls.buttonSize / 2,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FCA5A5',
  },
  card: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 240,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  body: { fontSize: 15, color: '#374151', lineHeight: 21 },
  legend: { gap: 8, marginTop: 4 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendPin: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendLabel: { fontSize: 14, color: '#374151' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  dots: { flexDirection: 'row', gap: 6 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
  },
  dotActive: { backgroundColor: '#DC2626' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  skipText: { color: '#6B7280', fontSize: 15 },
  nextButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  nextButtonPressed: { backgroundColor: '#B91C1C' },
  nextText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
