// Tipos compartidos con el backend. Cambiar acá si cambia el contrato de la
// API. Espejo de mobile/src/types.ts, recortado a lo que usa un cliente
// solo-lectura (sin los tipos de creación/votación).

export type CrimeType = 'asalto' | 'robo_vehiculo' | 'robo_moto' | 'extorsion';

export const CRIME_TYPE_LABELS: Record<CrimeType, string> = {
  asalto: 'Asalto',
  robo_vehiculo: 'Robo de vehículo',
  robo_moto: 'Robo de motocicleta',
  extorsion: 'Extorsión',
};

export const CRIME_TYPE_COLORS: Record<CrimeType, string> = {
  asalto: '#E53935',
  robo_vehiculo: '#FB8C00',
  robo_moto: '#FDD835',
  extorsion: '#8E24AA',
};

export interface NearbyReport {
  id: string;
  crimeType: CrimeType;
  title: string;
  latitude: number;
  longitude: number;
  createdAt: string;
  minutesAgo: number;
  confirmations: number;
  falseReports: number;
}

export interface ReportDetail {
  id: string;
  crimeType: CrimeType;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  createdAt: string;
  expiresAt: string | null;
  confirmations: number;
  falseReports: number;
  status: 'active' | 'resolved' | 'false';
}
