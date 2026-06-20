const db = require('../db/pool');

// Mueve reportes vencidos de la capa en vivo (reports) al histórico anonimizado
// (reports_historical), descartando device_uuid pero preservando ubicación,
// tipo de delito, fecha y contadores finales para análisis posterior.
// Los reportes con expires_at = NULL (ej. extorsión) son persistentes y no se mueven.
async function expireReports() {
  const result = await db.query(`
    WITH expired AS (
      DELETE FROM reports
      WHERE status = 'active'
        AND expires_at IS NOT NULL
        AND expires_at <= NOW()
      RETURNING id, crime_type, latitude, longitude, created_at,
                confirmations_count, false_reports_count
    )
    INSERT INTO reports_historical
      (id, crime_type, latitude, longitude, created_at,
       final_confirmations, final_false_reports)
    SELECT id, crime_type, latitude, longitude, created_at,
           confirmations_count, false_reports_count
    FROM expired
    RETURNING id
  `);
  return result.rows.length;
}

function startExpirationJob(intervalMs = 5 * 60 * 1000) {
  const tick = async () => {
    try {
      const moved = await expireReports();
      if (moved > 0) {
        console.log(`[expire] ${moved} reporte(s) movidos a reports_historical`);
      }
    } catch (err) {
      console.error('[expire] error ejecutando job:', err);
    }
  };

  // Ejecuta una vez al arrancar y luego cada intervalMs.
  tick();
  const handle = setInterval(tick, intervalMs);
  handle.unref(); // no bloquea el shutdown del proceso

  return handle;
}

module.exports = { expireReports, startExpirationJob };
