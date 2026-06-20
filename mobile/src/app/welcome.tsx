import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useOnboarding } from '../lib/onboarding';

type Feature = {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  body: string;
};

const FEATURES: Feature[] = [
  {
    icon: 'incognito',
    title: 'Anónimo por diseño',
    body: 'Sin cuenta, sin nombre, sin teléfono. Nadie sabe quién reporta.',
  },
  {
    icon: 'account-check',
    title: 'Validación comunitaria',
    body: 'Los vecinos confirman o descartan cada reporte.',
  },
  {
    icon: 'map-marker-radius',
    title: 'Mapa en vivo',
    body: 'Los reportes aparecen al instante y expiran solos.',
  },
];

export default function WelcomeScreen() {
  const { completeOnboarding } = useOnboarding();
  const [starting, setStarting] = useState(false);

  async function start() {
    if (starting) return;
    setStarting(true);
    try {
      // Pedimos el permiso acá (con contexto) en lugar de sorprender al
      // usuario en el mapa. Si lo niega, el mapa igual funciona centrado
      // en Ciudad de Guatemala.
      await Location.requestForegroundPermissionsAsync();
    } catch {
      // Sin permiso no se bloquea el onboarding.
    }
    await completeOnboarding();
    // No navegamos: al marcar onboarded, el guard de esta pantalla pasa a
    // false y expo-router redirige solo al mapa (ruta ancla).
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <View style={styles.logoCircle}>
            <MaterialCommunityIcons name="shield-alert" size={44} color="#fff" />
          </View>
          <Text style={styles.appName}>Reportar Robos GT</Text>
          <Text style={styles.tagline}>
            El mapa en vivo de la inseguridad en Guatemala, hecho entre todos.
          </Text>
        </View>

        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f.title} style={styles.feature}>
              <View style={styles.featureIcon}>
                <MaterialCommunityIcons name={f.icon} size={26} color="#DC2626" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureBody}>{f.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.permissionNote}>
            Para mostrarte lo que pasa cerca, te vamos a pedir acceso a tu
            ubicación.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.startButton,
              pressed && styles.startButtonPressed,
              starting && styles.startButtonDisabled,
            ]}
            onPress={start}
            disabled={starting}
            accessibilityLabel="Comenzar a usar la app"
          >
            {starting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.startText}>Comenzar</Text>
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  container: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 16,
    justifyContent: 'space-between',
  },
  hero: { alignItems: 'center', gap: 12, marginTop: 24 },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: { fontSize: 26, fontWeight: '700', color: '#111827' },
  tagline: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  features: { gap: 20 },
  feature: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1, gap: 2 },
  featureTitle: { fontSize: 16, fontWeight: '600', color: '#111827' },
  featureBody: { fontSize: 14, color: '#6B7280', lineHeight: 20 },
  footer: { gap: 12 },
  permissionNote: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
  startButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  startButtonPressed: { backgroundColor: '#B91C1C' },
  startButtonDisabled: { backgroundColor: '#9CA3AF' },
  startText: { color: '#fff', fontSize: 17, fontWeight: '600' },
});
