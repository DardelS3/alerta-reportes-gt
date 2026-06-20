import Constants from 'expo-constants';
import { Platform } from 'react-native';

type Extra = {
  apiUrl?: string;
  apiKey?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

// Cuando Expo Go corre en un dispositivo físico, `hostUri` apunta a la
// IP de la Mac en la LAN (ej. "192.168.1.5:8081"). La usamos para que
// el teléfono pueda hablar con el backend que corre en la Mac.
function devServerHost(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    // @ts-ignore — disponible en runtime aunque el tipo no lo expone
    Constants.expoGoConfig?.hostUri;
  if (!hostUri || typeof hostUri !== 'string') return null;
  return hostUri.split(':')[0];
}

function resolveApiUrl(configured: string): string {
  const isLocal =
    configured.includes('localhost') || configured.includes('127.0.0.1');
  if (!isLocal) return configured;

  const lanHost = devServerHost();
  const isLanIp = lanHost && lanHost !== 'localhost' && lanHost !== '127.0.0.1';

  // Dispositivo físico (iOS o Android): usar la IP LAN que nos dio Expo.
  if (isLanIp) {
    return configured.replace(/localhost|127\.0\.0\.1/, lanHost);
  }

  // Android emulator: localhost del host es 10.0.2.2.
  if (Platform.OS === 'android') {
    return configured.replace(/localhost|127\.0\.0\.1/, '10.0.2.2');
  }

  // iOS simulator: localhost funciona porque comparte la red con la Mac.
  return configured;
}

export const API_URL = resolveApiUrl(extra.apiUrl ?? 'http://localhost:3000');
export const API_KEY = extra.apiKey ?? '';

if (__DEV__) {
  console.log('[config] API_URL =', API_URL);
}
