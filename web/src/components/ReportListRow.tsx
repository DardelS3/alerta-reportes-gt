import { CrimePin } from './CrimePin';
import { timeAgo } from '../lib/format';
import { CRIME_TYPE_LABELS } from '../types';
import type { NearbyReport } from '../types';

type Props = {
  report: NearbyReport;
  active: boolean;
  onClick: () => void;
};

export function ReportListRow({ report, active, onClick }: Props) {
  return (
    <li>
      <button
        type="button"
        className={`report-row${active ? ' report-row-active' : ''}`}
        onClick={onClick}
      >
        <CrimePin crimeType={report.crimeType} size={32} />
        <span className="report-row-text">
          <span className="report-row-title">{report.title}</span>
          <span className="report-row-meta">
            {CRIME_TYPE_LABELS[report.crimeType]} · {timeAgo(report.minutesAgo)}
          </span>
        </span>
        <span className="report-row-counts">
          <span className="report-row-count report-row-count-positive">✓ {report.confirmations}</span>
          <span className="report-row-count report-row-count-negative">✗ {report.falseReports}</span>
        </span>
      </button>
    </li>
  );
}
