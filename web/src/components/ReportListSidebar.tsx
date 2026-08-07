import { ReportListRow } from './ReportListRow';
import type { NearbyReport } from '../types';

type Props = {
  reports: NearbyReport[];
  selectedReportId: string | null;
  onSelectReport: (report: NearbyReport) => void;
  open: boolean;
  onClose: () => void;
};

export function ReportListSidebar({ reports, selectedReportId, onSelectReport, open, onClose }: Props) {
  return (
    <>
      <aside className={`sidebar${open ? ' sidebar-open' : ''}`} aria-hidden={!open}>
        <div className="sidebar-header">
          <h2 className="sidebar-title">Reportes ({reports.length})</h2>
          <button type="button" className="sidebar-close" onClick={onClose} aria-label="Cerrar lista">
            ×
          </button>
        </div>
        {reports.length === 0 ? (
          <p className="sidebar-empty">No hay reportes en esta zona del mapa.</p>
        ) : (
          <ul className="report-list">
            {reports.map((r) => (
              <ReportListRow
                key={r.id}
                report={r}
                active={r.id === selectedReportId}
                onClick={() => onSelectReport(r)}
              />
            ))}
          </ul>
        )}
      </aside>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
    </>
  );
}
