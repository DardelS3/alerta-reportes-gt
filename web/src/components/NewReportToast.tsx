import { useEffect } from 'react';

import { CrimePin } from './CrimePin';
import { CRIME_TYPE_LABELS } from '../types';
import type { NearbyReport } from '../types';

type Props = {
  report: NearbyReport;
  onPress: () => void;
  onDismiss: () => void;
};

const AUTO_HIDE_MS = 6000;

// Banner que aparece cuando llega un reporte nuevo por socket, se
// autooculta a los 6s. Click abre el detalle. Espejo de
// mobile/src/components/NewReportAlert.tsx (sin la vibración, propia de
// mobile).
export function NewReportToast({ report, onPress, onDismiss }: Props) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, AUTO_HIDE_MS);
    return () => clearTimeout(timer);
    // Reinicia el timer solo cuando cambia el reporte mostrado, no en cada
    // render (onDismiss es estable vía useCallback en useNearbyReports).
  }, [report.id, onDismiss]);

  return (
    <div className="new-report-toast">
      <button type="button" className="new-report-toast-card" onClick={onPress}>
        <CrimePin crimeType={report.crimeType} size={40} />
        <span className="new-report-toast-text">
          <span className="new-report-toast-title">Nuevo reporte cerca</span>
          <span className="new-report-toast-subtitle">
            {CRIME_TYPE_LABELS[report.crimeType]} · {report.title}
          </span>
        </span>
        <span className="new-report-toast-cta">Ver</span>
      </button>
    </div>
  );
}
