// Tipos compartidos con el backend. Cambiar acá si cambia el contrato de la API.

export type CrimeType =
  | 'asalto'
  | 'robo_vehiculo'
  | 'robo_moto'
  | 'extorsion';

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

// Íconos de MaterialCommunityIcons para distinguir tipos visualmente
// en el mapa y en la UI (chips, pills, banners).
export const CRIME_TYPE_ICONS: Record<
  CrimeType,
  'alert-octagon' | 'car' | 'motorbike' | 'phone-in-talk'
> = {
  asalto: 'alert-octagon',
  robo_vehiculo: 'car',
  robo_moto: 'motorbike',
  extorsion: 'phone-in-talk',
};

// Títulos pre-armados por tipo de delito. El usuario puede elegir uno o
// escribir el suyo libremente.
export const TITLE_SUGGESTIONS: Record<CrimeType, string[]> = {
  asalto: [
    'Asalto con arma',
    'Asalto sin arma',
    'Asalto a transeúnte',
    'Asalto en transporte público',
  ],
  robo_vehiculo: [
    'Robo de vehículo estacionado',
    'Robo con violencia',
    'Intento de robo',
  ],
  robo_moto: [
    'Robo de motocicleta',
    'Robo con violencia',
    'Intento de robo',
  ],
  extorsion: [
    'Llamada de extorsión',
    'Mensaje de extorsión',
    'Cobro de "renta"',
  ],
};

export type ValidationType = 'confirm' | 'false';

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

export interface CreateReportPayload {
  crimeType: CrimeType;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  gpsAccuracy?: number;
  deviceUUID: string;
}

export interface CreateReportResponse {
  reportId: string;
  status: 'created';
}

export interface ValidateReportPayload {
  deviceUUID: string;
  validationType: ValidationType;
}

export interface ValidateReportResponse {
  status: 'validated';
  confirmations?: number;
  falseReports?: number;
  // Presente solo cuando este voto hizo que el reporte cruzara el umbral de
  // auto-resolución del backend (ver AUTO_RESOLVE_FALSE_THRESHOLD).
  reportStatus?: 'false';
}
