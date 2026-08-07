import { useEffect, useState } from 'react';

import { api, ApiError } from '../lib/api';
import { timeAgo } from '../lib/format';
import { CrimeBadge } from './CrimeBadge';
import type { ReportDetail } from '../types';

type Props = {
  reportId: string;
  onClose: () => void;
};

// Panel de detalle, sin botones de confirmar/marcar falso: crear y votar
// se quedan exclusivos de mobile por ahora (ver plan de la versión web).
export function ReportDetailPanel({ reportId, onClose }: Props) {
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setReport(null);
    setError(null);
    api.getById(reportId).then(
      (data) => {
        if (!cancelled) setReport(data);
      },
      (e: unknown) => {
        if (cancelled) return;
        setError(e instanceof ApiError ? `${e.status} ${e.message}` : String(e));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [reportId]);

  return (
    <div className="report-panel-backdrop" onClick={onClose}>
      <div
        className="report-panel"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="report-panel-close" onClick={onClose} aria-label="Cerrar">
          ×
        </button>

        {error && <p className="report-panel-error">No se pudo cargar el reporte ({error}).</p>}
        {!report && !error && <p className="report-panel-loading">Cargando…</p>}

        {report && (
          <>
            <CrimeBadge crimeType={report.crimeType} />
            <h2 className="report-panel-title">{report.title}</h2>
            <p className="report-panel-meta">
              {timeAgo(Math.floor((Date.now() - new Date(report.createdAt).getTime()) / 60_000))}
            </p>
            <p className="report-panel-description">{report.description}</p>
            <div className="report-panel-counters">
              <div className="report-panel-counter report-panel-counter-positive">
                <span className="report-panel-counter-icon">✓</span>
                <span className="report-panel-counter-number">{report.confirmations}</span>
                <span className="report-panel-counter-label">confirmaciones</span>
              </div>
              <div className="report-panel-counter report-panel-counter-negative">
                <span className="report-panel-counter-icon">✗</span>
                <span className="report-panel-counter-number">{report.falseReports}</span>
                <span className="report-panel-counter-label">reportes falsos</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
