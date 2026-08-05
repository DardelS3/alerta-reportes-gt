import * as SecureStore from 'expo-secure-store';

import type { CrimeType } from '../types';

const KEY = 'map_filters_v1';
const ALL_TYPES: CrimeType[] = [
  'asalto',
  'robo_vehiculo',
  'robo_moto',
  'extorsion',
];

// Cache en memoria — los filtros se leen en cada render de los chips
// y queremos evitar IO repetido a SecureStore.
let cached: Set<CrimeType> | null = null;

async function readAll(): Promise<Set<CrimeType>> {
  if (cached) return cached;
  const raw = await SecureStore.getItemAsync(KEY);
  if (!raw) {
    // Default: todos los tipos activos. No persistimos hasta el primer toggle
    // para no escribir innecesariamente en SecureStore.
    cached = new Set(ALL_TYPES);
    return cached;
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // Filtra cualquier valor inválido por si cambia el enum a futuro.
      cached = new Set(
        parsed.filter((t): t is CrimeType => ALL_TYPES.includes(t))
      );
    } else {
      cached = new Set(ALL_TYPES);
    }
  } catch {
    cached = new Set(ALL_TYPES);
  }
  return cached;
}

async function writeAll(next: Set<CrimeType>): Promise<void> {
  cached = next;
  await SecureStore.setItemAsync(KEY, JSON.stringify([...next]));
}

export async function getActiveTypes(): Promise<Set<CrimeType>> {
  return readAll();
}

export async function toggleType(t: CrimeType): Promise<Set<CrimeType>> {
  const current = await readAll();
  const next = new Set(current);
  if (next.has(t)) {
    next.delete(t);
  } else {
    next.add(t);
  }
  await writeAll(next);
  return next;
}
