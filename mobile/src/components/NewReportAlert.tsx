import { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CrimePin } from './CrimePin';
import { CRIME_TYPE_LABELS, type NearbyReport } from '../types';

type Props = {
  report: NearbyReport;
  onPress: () => void;
  onDismiss: () => void;
};

const HIDDEN_Y = -160;
const AUTO_HIDE_MS = 6000;

// Alerta in-app cuando llega un reporte nuevo por socket: banner que baja
// desde arriba, vibra, y se va solo a los 6s. Tocarlo abre el detalle.
// Si llega otro reporte mientras está visible, el contenido se reemplaza
// y el contador de auto-cierre se reinicia (efecto keyed por report.id).
export function NewReportAlert({ report, onPress, onDismiss }: Props) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(HIDDEN_Y)).current;

  function hide(after?: () => void) {
    Animated.timing(translateY, {
      toValue: HIDDEN_Y,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      onDismiss();
      after?.();
    });
  }

  useEffect(() => {
    Vibration.vibrate(250);
    Animated.spring(translateY, {
      toValue: 0,
      friction: 8,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => hide(), AUTO_HIDE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report.id]);

  return (
    <Animated.View
      style={[
        styles.wrapper,
        { top: insets.top + 8, transform: [{ translateY }] },
      ]}
    >
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => hide(onPress)}
        accessibilityLabel="Ver el reporte nuevo"
      >
        <CrimePin crimeType={report.crimeType} size={40} />
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            Nuevo reporte cerca
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {CRIME_TYPE_LABELS[report.crimeType]} · {report.title}
          </Text>
        </View>
        <Text style={styles.cta}>Ver</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  cardPressed: { backgroundColor: '#F9FAFB' },
  text: { flex: 1, gap: 1 },
  title: { fontSize: 15, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 13, color: '#6B7280' },
  cta: { fontSize: 15, fontWeight: '600', color: '#DC2626' },
});
