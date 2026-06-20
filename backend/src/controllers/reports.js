const db = require('../db/pool');
const realtime = require('../realtime');

const CRIME_TYPES = ['asalto', 'robo_vehiculo', 'robo_moto', 'extorsion'];
const VALIDATION_TYPES = ['confirm', 'false'];

// Horas de vigencia en la capa "en vivo" por tipo de delito.
// extorsion = null significa persistente (no expira por tiempo).
const EXPIRATION_HOURS = {
  asalto: 3,
  robo_vehiculo: 6,
  robo_moto: 6,
  extorsion: null,
};

function validateCreatePayload(body) {
  const errors = [];
  if (!body || typeof body !== 'object') return ['body inválido'];

  if (!body.crimeType) {
    errors.push('crimeType es obligatorio');
  } else if (!CRIME_TYPES.includes(body.crimeType)) {
    errors.push(`crimeType inválido (permitidos: ${CRIME_TYPES.join(', ')})`);
  }

  if (typeof body.title !== 'string' || body.title.trim().length === 0) {
    errors.push('title es obligatorio');
  } else if (body.title.length > 255) {
    errors.push('title máximo 255 caracteres');
  }

  if (typeof body.description !== 'string' || body.description.trim().length === 0) {
    errors.push('description es obligatoria');
  } else if (body.description.length > 500) {
    errors.push('description máximo 500 caracteres');
  }

  if (typeof body.latitude !== 'number' || body.latitude < -90 || body.latitude > 90) {
    errors.push('latitude debe ser número entre -90 y 90');
  }
  if (typeof body.longitude !== 'number' || body.longitude < -180 || body.longitude > 180) {
    errors.push('longitude debe ser número entre -180 y 180');
  }

  if (body.gpsAccuracy !== undefined && body.gpsAccuracy !== null) {
    if (typeof body.gpsAccuracy !== 'number' || body.gpsAccuracy < 0) {
      errors.push('gpsAccuracy debe ser número >= 0');
    }
  }

  if (typeof body.deviceUUID !== 'string' || body.deviceUUID.trim().length === 0) {
    errors.push('deviceUUID es obligatorio');
  }

  return errors;
}

async function createReport(req, res, next) {
  try {
    const errors = validateCreatePayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: 'validation_failed', details: errors });
    }

    const {
      crimeType,
      title,
      description,
      latitude,
      longitude,
      gpsAccuracy,
      deviceUUID,
    } = req.body;

    const hours = EXPIRATION_HOURS[crimeType];
    const expiresAt =
      hours === null ? null : new Date(Date.now() + hours * 60 * 60 * 1000);

    const result = await db.query(
      `INSERT INTO reports
        (device_uuid, crime_type, title, description, latitude, longitude, gps_accuracy, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, created_at`,
      [
        deviceUUID,
        crimeType,
        title.trim(),
        description.trim(),
        latitude,
        longitude,
        gpsAccuracy ?? null,
        expiresAt,
      ]
    );

    const row = result.rows[0];

    // Notifica a los clientes suscritos a la zona, con el mismo shape
    // que devuelve GET /reports/nearby.
    realtime.emitReportCreated({
      id: row.id,
      crimeType,
      title: title.trim(),
      latitude,
      longitude,
      createdAt: row.created_at.toISOString(),
      minutesAgo: 0,
      confirmations: 0,
      falseReports: 0,
    });

    res.status(201).json({ reportId: row.id, status: 'created' });
  } catch (err) {
    next(err);
  }
}

async function getNearbyReports(req, res, next) {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    const radiusMeters = Number(req.query.radiusMeters);

    const errors = [];
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      errors.push('latitude requerida (-90 a 90)');
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      errors.push('longitude requerida (-180 a 180)');
    }
    if (!Number.isFinite(radiusMeters) || radiusMeters <= 0 || radiusMeters > 50_000) {
      errors.push('radiusMeters requerido (>0 y <=50000)');
    }
    if (errors.length > 0) {
      return res.status(400).json({ error: 'validation_failed', details: errors });
    }

    const result = await db.query(
      `SELECT
         id,
         crime_type,
         title,
         latitude,
         longitude,
         created_at,
         (EXTRACT(EPOCH FROM (NOW() - created_at)) / 60)::int AS minutes_ago,
         confirmations_count,
         false_reports_count
       FROM reports
       WHERE status = 'active'
         AND (expires_at IS NULL OR expires_at > NOW())
         AND earth_box(ll_to_earth($1::float8, $2::float8), $3::float8) @> ll_to_earth(latitude, longitude)
         AND earth_distance(ll_to_earth($1::float8, $2::float8), ll_to_earth(latitude, longitude)) <= $3::float8
       ORDER BY created_at DESC`,
      [latitude, longitude, radiusMeters]
    );

    res.json(
      result.rows.map((r) => ({
        id: r.id,
        crimeType: r.crime_type,
        title: r.title,
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        createdAt: r.created_at.toISOString(),
        minutesAgo: r.minutes_ago,
        confirmations: r.confirmations_count,
        falseReports: r.false_reports_count,
      }))
    );
  } catch (err) {
    next(err);
  }
}

async function getReportById(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query(
      `SELECT id, crime_type, title, description, latitude, longitude,
              created_at, expires_at, confirmations_count, false_reports_count, status
       FROM reports
       WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'report_not_found' });
    }

    const r = result.rows[0];
    res.json({
      id: r.id,
      crimeType: r.crime_type,
      title: r.title,
      description: r.description,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      createdAt: r.created_at.toISOString(),
      expiresAt: r.expires_at ? r.expires_at.toISOString() : null,
      confirmations: r.confirmations_count,
      falseReports: r.false_reports_count,
      status: r.status,
    });
  } catch (err) {
    // UUID inválido genera error 22P02 en Postgres
    if (err.code === '22P02') {
      return res.status(404).json({ error: 'report_not_found' });
    }
    next(err);
  }
}

async function validateReport(req, res, next) {
  try {
    const { id } = req.params;
    const { deviceUUID, validationType } = req.body || {};

    const errors = [];
    if (typeof deviceUUID !== 'string' || deviceUUID.trim().length === 0) {
      errors.push('deviceUUID es obligatorio');
    }
    if (!VALIDATION_TYPES.includes(validationType)) {
      errors.push(`validationType inválido (permitidos: ${VALIDATION_TYPES.join(', ')})`);
    }
    if (errors.length > 0) {
      return res.status(400).json({ error: 'validation_failed', details: errors });
    }

    const column =
      validationType === 'confirm' ? 'confirmations_count' : 'false_reports_count';

    const outcome = await db.withTransaction(async (client) => {
      const reportRes = await client.query(
        `SELECT id FROM reports WHERE id = $1 AND status = 'active'`,
        [id]
      );
      if (reportRes.rows.length === 0) {
        return { kind: 'not_found' };
      }

      try {
        await client.query(
          `INSERT INTO validations (report_id, device_uuid, validation_type) VALUES ($1, $2, $3)`,
          [id, deviceUUID, validationType]
        );
      } catch (e) {
        if (e.code === '23505') return { kind: 'duplicate' };
        throw e;
      }

      const updated = await client.query(
        `UPDATE reports SET ${column} = ${column} + 1 WHERE id = $1 RETURNING ${column}`,
        [id]
      );
      return { kind: 'ok', count: updated.rows[0][column] };
    });

    if (outcome.kind === 'not_found') {
      return res.status(404).json({ error: 'report_not_found' });
    }
    if (outcome.kind === 'duplicate') {
      return res.status(409).json({ error: 'already_voted' });
    }

    const responseKey = validationType === 'confirm' ? 'confirmations' : 'falseReports';
    res.json({ status: 'validated', [responseKey]: outcome.count });
  } catch (err) {
    if (err.code === '22P02') {
      return res.status(404).json({ error: 'report_not_found' });
    }
    next(err);
  }
}

module.exports = {
  createReport,
  getNearbyReports,
  getReportById,
  validateReport,
  // exportados para tests
  CRIME_TYPES,
  EXPIRATION_HOURS,
};
