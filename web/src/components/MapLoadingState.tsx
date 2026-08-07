export function MapLoadingState() {
  return (
    <div className="map-overlay-state" role="status" aria-live="polite">
      <div className="spinner" />
      <span>Cargando reportes…</span>
    </div>
  );
}
