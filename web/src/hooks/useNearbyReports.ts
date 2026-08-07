import { useCallback, useEffect, useRef, useState } from 'react';

import { api, ApiError } from '../lib/api';
import { getSocket } from '../lib/socket';
import { MIN_RADIUS_METERS, MAX_RADIUS_METERS } from '../lib/radius';
import type { CrimeType, NearbyReport } from '../types';

export type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

// ~111 km por grado de latitud. Convertimos el viewport del mapa a radio
// para pedir reportes proporcionales a lo que el usuario ve en pantalla.
// Acotado a [MIN_RADIUS_METERS, MAX_RADIUS_METERS], igual que en mobile
// (mobile/src/app/(drawer)/index.tsx) y que la validación del backend.
function regionToRadiusMeters(r: MapRegion): number {
  const approx = r.latitudeDelta * 111_000;
  return Math.min(MAX_RADIUS_METERS, Math.max(MIN_RADIUS_METERS, Math.round(approx)));
}

type Status = 'loading' | 'ready' | 'error';

export function useNearbyReports(activeTypes: Set<CrimeType>) {
  const [reports, setReports] = useState<NearbyReport[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [newReport, setNewReport] = useState<NearbyReport | null>(null);

  // Espejos para consultar desde handlers del socket (montados una sola vez)
  // sin volver a suscribirlos en cada cambio de estado.
  const reportsRef = useRef<NearbyReport[]>([]);
  reportsRef.current = reports;
  const activeTypesRef = useRef<Set<CrimeType>>(activeTypes);
  activeTypesRef.current = activeTypes;
  const lastRegionRef = useRef<MapRegion | null>(null);

  const loadRegion = useCallback(async (region: MapRegion) => {
    lastRegionRef.current = region;
    const socket = getSocket();
    if (socket.connected) {
      socket.emit('region:subscribe', region);
    }
    try {
      const data = await api.getNearby(
        region.latitude,
        region.longitude,
        regionToRadiusMeters(region)
      );
      setReports(data);
      setStatus('ready');
    } catch (e) {
      const msg = e instanceof ApiError ? `${e.status} ${e.message}` : String(e);
      console.warn('[map] no se pudieron cargar reportes:', msg);
      setStatus('error');
    }
  }, []);

  const clearNewReport = useCallback(() => setNewReport(null), []);

  // Reportes en vivo: el socket se suscribe a la región visible y agrega
  // pines al instante cuando alguien reporta dentro de ella.
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      // Cubre conexión inicial y reconexiones (el server olvida las salas).
      if (lastRegionRef.current) socket.emit('region:subscribe', lastRegionRef.current);
    };
    const onReportCreated = (report: NearbyReport) => {
      if (reportsRef.current.some((r) => r.id === report.id)) return;
      // Si el tipo está filtrado, ignoramos el reporte completo (ni pin ni toast).
      if (!activeTypesRef.current.has(report.crimeType)) return;
      setReports((prev) => (prev.some((r) => r.id === report.id) ? prev : [report, ...prev]));
      setNewReport(report);
    };
    const onReportResolved = ({ id }: { id: string }) => {
      setReports((prev) => prev.filter((r) => r.id !== id));
      setNewReport((prev) => (prev?.id === id ? null : prev));
    };

    socket.on('connect', onConnect);
    socket.on('report:created', onReportCreated);
    socket.on('report:resolved', onReportResolved);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('report:created', onReportCreated);
      socket.off('report:resolved', onReportResolved);
      socket.disconnect();
    };
  }, []);

  return { reports, status, newReport, clearNewReport, loadRegion };
}
