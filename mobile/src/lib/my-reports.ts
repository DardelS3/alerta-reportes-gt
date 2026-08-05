import * as SecureStore from 'expo-secure-store';

import type { CrimeType } from '../types';

const KEY = 'my_reports_v1';
const MAX_ITEMS = 200;

export interface MyReportRef {
  id: string;
  crimeType: CrimeType;
  title: string;
  createdAt: string;
}

// Cache en memoria para no pegarle a SecureStore en cada render de la lista.
// Se invalida al agregar/limpiar.
let cached: MyReportRef[] | null = null;

async function readAll(): Promise<MyReportRef[]> {
  if (cached) return cached;
  const raw = await SecureStore.getItemAsync(KEY);
  if (!raw) {
    cached = [];
    return cached;
  }
  try {
    const parsed = JSON.parse(raw);
    cached = Array.isArray(parsed) ? parsed : [];
  } catch {
    // Si el JSON está corrupto, lo descartamos antes que romper la app.
    cached = [];
  }
  return cached;
}

async function writeAll(list: MyReportRef[]): Promise<void> {
  cached = list;
  await SecureStore.setItemAsync(KEY, JSON.stringify(list));
}

export async function addMyReport(report: MyReportRef): Promise<void> {
  const list = await readAll();
  // Si por alguna razón ya estaba (reintento), lo reemplazamos al frente.
  const without = list.filter((r) => r.id !== report.id);
  const next = [report, ...without].slice(0, MAX_ITEMS);
  await writeAll(next);
}

export async function getMyReports(): Promise<MyReportRef[]> {
  return readAll();
}

export async function clearMyReports(): Promise<void> {
  await writeAll([]);
}
