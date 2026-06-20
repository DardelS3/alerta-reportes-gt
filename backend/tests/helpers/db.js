const db = require('../../src/db/pool');

async function truncateAll() {
  // CASCADE limpia validations por FK.
  await db.query('TRUNCATE reports, reports_historical RESTART IDENTITY CASCADE');
}

async function seedReport(overrides = {}) {
  const row = {
    device_uuid: 'device-test',
    crime_type: 'asalto',
    title: 'Reporte de prueba',
    description: 'Descripción de prueba',
    latitude: 14.6349,
    longitude: -90.5069,
    gps_accuracy: 5.0,
    expires_at: new Date(Date.now() + 3 * 60 * 60 * 1000),
    ...overrides,
  };

  const result = await db.query(
    `INSERT INTO reports
      (device_uuid, crime_type, title, description, latitude, longitude, gps_accuracy, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [
      row.device_uuid,
      row.crime_type,
      row.title,
      row.description,
      row.latitude,
      row.longitude,
      row.gps_accuracy,
      row.expires_at,
    ]
  );
  return result.rows[0].id;
}

module.exports = { truncateAll, seedReport };
