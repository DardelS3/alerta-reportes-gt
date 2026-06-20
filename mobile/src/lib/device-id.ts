import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const KEY = 'device_uuid_v1';

let cached: string | null = null;

// UUID único y persistente por dispositivo. Se genera la primera vez y
// se guarda en SecureStore (Keychain en iOS, EncryptedSharedPreferences en Android).
// Si el usuario reinstala la app, se genera uno nuevo — comportamiento esperado.
export async function getDeviceId(): Promise<string> {
  if (cached) return cached;

  const existing = await SecureStore.getItemAsync(KEY);
  if (existing) {
    cached = existing;
    return existing;
  }

  const fresh = Crypto.randomUUID();
  await SecureStore.setItemAsync(KEY, fresh);
  cached = fresh;
  return fresh;
}
