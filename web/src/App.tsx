import { useCallback, useEffect, useRef, useState } from 'react';

import { MapView } from './components/MapView';
import { MapFilterChips } from './components/MapFilterChips';
import { RecenterControl } from './components/RecenterControl';
import { SidebarToggleButton } from './components/SidebarToggleButton';
import { ReportListSidebar } from './components/ReportListSidebar';
import { HelpMenuButton } from './components/HelpMenuButton';
import { WelcomeTutorial } from './components/WelcomeTutorial';
import { HelpPanel } from './components/HelpPanel';
import { NewReportToast } from './components/NewReportToast';
import { ReportDetailPanel } from './components/ReportDetailPanel';
import { MapLoadingState } from './components/MapLoadingState';
import { MapErrorState } from './components/MapErrorState';
import { useNearbyReports, type MapRegion } from './hooks/useNearbyReports';
import { hasSeenTutorial, markTutorialSeen } from './lib/onboarding';
import type { CrimeType, NearbyReport } from './types';
import './App.css';

const ALL_TYPES: CrimeType[] = ['asalto', 'robo_vehiculo', 'robo_moto', 'extorsion'];

function App() {
  const mapRef = useRef<google.maps.Map | null>(null);
  const [activeTypes, setActiveTypes] = useState<Set<CrimeType>>(new Set(ALL_TYPES));
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'help' | 'tutorial' | null>(null);
  const { reports, status, newReport, clearNewReport, loadRegion } = useNearbyReports(activeTypes);

  useEffect(() => {
    if (!hasSeenTutorial()) setActiveModal('tutorial');
  }, []);

  const handleIdleRegion = useCallback(
    (region: MapRegion) => {
      loadRegion(region);
    },
    [loadRegion]
  );

  function toggleType(t: CrimeType) {
    setActiveTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) {
        next.delete(t);
      } else {
        next.add(t);
      }
      return next;
    });
  }

  function openReport(id: string) {
    setSelectedReportId(id);
    clearNewReport();
  }

  function panToReport(report: NearbyReport) {
    mapRef.current?.panTo({ lat: report.latitude, lng: report.longitude });
  }

  function handleSelectFromSidebar(report: NearbyReport) {
    openReport(report.id);
    panToReport(report);
  }

  function closeTutorial() {
    markTutorialSeen();
    setActiveModal(null);
  }

  const visibleReports = reports.filter((r) => activeTypes.has(r.crimeType));

  return (
    <div className="app">
      <ReportListSidebar
        reports={visibleReports}
        selectedReportId={selectedReportId}
        onSelectReport={handleSelectFromSidebar}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="map-pane">
        <MapView
          reports={reports}
          activeTypes={activeTypes}
          onIdleRegion={handleIdleRegion}
          onSelectReport={openReport}
          mapRef={mapRef}
        />

        <header className="app-header">
          <h1 className="app-title">Reportar Robos GT</h1>
          <MapFilterChips active={activeTypes} onToggle={toggleType} />
        </header>

        <div className="map-controls">
          <HelpMenuButton
            onOpenTutorial={() => setActiveModal('tutorial')}
            onOpenHelp={() => setActiveModal('help')}
          />
          <SidebarToggleButton open={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
          <RecenterControl mapRef={mapRef} />
        </div>

        {status === 'loading' && <MapLoadingState />}
        {status === 'error' && <MapErrorState />}

        {newReport && (
          <NewReportToast
            report={newReport}
            onPress={() => openReport(newReport.id)}
            onDismiss={clearNewReport}
          />
        )}
      </div>

      {selectedReportId && (
        <ReportDetailPanel reportId={selectedReportId} onClose={() => setSelectedReportId(null)} />
      )}

      {activeModal === 'tutorial' && (
        <WelcomeTutorial
          variant={hasSeenTutorial() ? 'reopened' : 'first-visit'}
          onClose={closeTutorial}
        />
      )}

      {activeModal === 'help' && <HelpPanel onClose={() => setActiveModal(null)} />}
    </div>
  );
}

export default App;
