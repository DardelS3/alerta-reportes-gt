// Límites de radiusMeters compartidos por GET /reports/nearby. Fijos (no
// configurables por env): no hay necesidad indicada de tunearlos por entorno.
const MIN_RADIUS_METERS = 1000;
const MAX_RADIUS_METERS = 25000;

module.exports = { MIN_RADIUS_METERS, MAX_RADIUS_METERS };
