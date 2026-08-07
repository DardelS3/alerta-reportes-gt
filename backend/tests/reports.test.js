const request = require('supertest');
const { createApp } = require('../src/app');
const db = require('../src/db/pool');
const { truncateAll, seedReport } = require('./helpers/db');

const API_KEY = 'test-api-key';
const DEVICE_A = 'device-uuid-aaaaaaaa';
const DEVICE_B = 'device-uuid-bbbbbbbb';
// Plaza de la Constitución, Guatemala (centro de referencia)
const PLAZA = { latitude: 14.6415, longitude: -90.5133 };

let app;

beforeAll(() => {
  process.env.API_KEY = API_KEY;
  app = createApp();
});

beforeEach(async () => {
  await truncateAll();
});

afterAll(async () => {
  await db.closePool();
});

function authed(req) {
  return req.set('X-API-Key', API_KEY);
}

describe('POST /reports', () => {
  const validBody = {
    crimeType: 'asalto',
    title: 'Asalto sin arma',
    description: 'Ocurrió en la esquina',
    latitude: PLAZA.latitude,
    longitude: PLAZA.longitude,
    gpsAccuracy: 5.0,
    deviceUUID: DEVICE_A,
  };

  it('crea un reporte con datos válidos y devuelve reportId UUID', async () => {
    const res = await authed(request(app).post('/reports')).send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('created');
    expect(res.body.reportId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
    );

    const row = await db.query('SELECT * FROM reports WHERE id = $1', [
      res.body.reportId,
    ]);
    expect(row.rows[0].crime_type).toBe('asalto');
    expect(row.rows[0].device_uuid).toBe(DEVICE_A);
    expect(row.rows[0].status).toBe('active');
  });

  it('asigna expires_at ~3h en el futuro para crimeType=asalto', async () => {
    const res = await authed(request(app).post('/reports')).send(validBody);
    const row = await db.query('SELECT expires_at FROM reports WHERE id = $1', [
      res.body.reportId,
    ]);
    const expiresAt = new Date(row.rows[0].expires_at);
    const minutesAhead = (expiresAt - Date.now()) / 60_000;
    expect(minutesAhead).toBeGreaterThan(170);
    expect(minutesAhead).toBeLessThan(190);
  });

  it('asigna expires_at ~6h para crimeType=robo_vehiculo', async () => {
    const res = await authed(request(app).post('/reports')).send({
      ...validBody,
      crimeType: 'robo_vehiculo',
    });
    const row = await db.query('SELECT expires_at FROM reports WHERE id = $1', [
      res.body.reportId,
    ]);
    const minutesAhead = (new Date(row.rows[0].expires_at) - Date.now()) / 60_000;
    expect(minutesAhead).toBeGreaterThan(350);
    expect(minutesAhead).toBeLessThan(370);
  });

  it('asigna expires_at NULL para crimeType=extorsion (persistente)', async () => {
    const res = await authed(request(app).post('/reports')).send({
      ...validBody,
      crimeType: 'extorsion',
    });
    const row = await db.query('SELECT expires_at FROM reports WHERE id = $1', [
      res.body.reportId,
    ]);
    expect(row.rows[0].expires_at).toBeNull();
  });

  it('rechaza con 400 si falta crimeType', async () => {
    const { crimeType, ...partial } = validBody;
    const res = await authed(request(app).post('/reports')).send(partial);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('validation_failed');
  });

  it('rechaza con 400 si crimeType no está en la lista', async () => {
    const res = await authed(request(app).post('/reports')).send({
      ...validBody,
      crimeType: 'homicidio',
    });
    expect(res.status).toBe(400);
  });

  it('rechaza con 400 si latitude está fuera de rango', async () => {
    const res = await authed(request(app).post('/reports')).send({
      ...validBody,
      latitude: 200,
    });
    expect(res.status).toBe(400);
  });

  it('rechaza con 400 si description excede 500 caracteres', async () => {
    const res = await authed(request(app).post('/reports')).send({
      ...validBody,
      description: 'x'.repeat(501),
    });
    expect(res.status).toBe(400);
  });

  it('rechaza con 401 sin API key', async () => {
    const res = await request(app).post('/reports').send(validBody);
    expect(res.status).toBe(401);
  });
});

describe('GET /reports/nearby', () => {
  beforeEach(async () => {
    // Reporte en la plaza
    await seedReport({
      device_uuid: DEVICE_A,
      latitude: PLAZA.latitude,
      longitude: PLAZA.longitude,
    });
    // Reporte ~150m al norte
    await seedReport({
      device_uuid: DEVICE_B,
      latitude: PLAZA.latitude + 0.00135,
      longitude: PLAZA.longitude,
      crime_type: 'robo_moto',
    });
    // Reporte lejano (~5km al este)
    await seedReport({
      device_uuid: 'device-lejano',
      latitude: PLAZA.latitude,
      longitude: PLAZA.longitude + 0.045,
    });
    // Reporte expirado
    await seedReport({
      device_uuid: 'device-expirado',
      latitude: PLAZA.latitude,
      longitude: PLAZA.longitude,
      expires_at: new Date(Date.now() - 60_000),
    });
  });

  it('devuelve solo reportes dentro del radio especificado', async () => {
    const res = await authed(
      request(app).get('/reports/nearby').query({
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        radiusMeters: 1000,
      })
    );
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    // Plaza + 150m al norte = 2; lejano (5km) excluido; expirado excluido
    expect(res.body).toHaveLength(2);
  });

  it('excluye reportes expirados', async () => {
    const res = await authed(
      request(app).get('/reports/nearby').query({
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        radiusMeters: 1000,
      })
    );
    const deviceUuids = res.body.map((r) => r.id);
    expect(deviceUuids).toHaveLength(2);
  });

  it('incluye minutesAgo, confirmations y falseReports', async () => {
    const res = await authed(
      request(app).get('/reports/nearby').query({
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        radiusMeters: 1000,
      })
    );
    const sample = res.body[0];
    expect(sample.minutesAgo).toBeGreaterThanOrEqual(0);
    expect(sample.confirmations).toBe(0);
    expect(sample.falseReports).toBe(0);
    expect(sample.crimeType).toBeDefined();
  });

  it('rechaza con 400 si falta latitude', async () => {
    const res = await authed(
      request(app)
        .get('/reports/nearby')
        .query({ longitude: PLAZA.longitude, radiusMeters: 500 })
    );
    expect(res.status).toBe(400);
  });

  it('rechaza con 400 si radiusMeters es 0 o negativo', async () => {
    const res = await authed(
      request(app).get('/reports/nearby').query({
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        radiusMeters: 0,
      })
    );
    expect(res.status).toBe(400);
  });

  it('rechaza con 400 si radiusMeters está por debajo del mínimo (1000)', async () => {
    const res = await authed(
      request(app).get('/reports/nearby').query({
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        radiusMeters: 999,
      })
    );
    expect(res.status).toBe(400);
  });

  it('rechaza con 400 si radiusMeters está por encima del máximo (25000)', async () => {
    const res = await authed(
      request(app).get('/reports/nearby').query({
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        radiusMeters: 25001,
      })
    );
    expect(res.status).toBe(400);
  });

  it('funciona sin X-API-Key (lectura pública para el sitio web)', async () => {
    const res = await request(app).get('/reports/nearby').query({
      latitude: PLAZA.latitude,
      longitude: PLAZA.longitude,
      radiusMeters: 1000,
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });
});

describe('POST /reports/:id/validate', () => {
  let reportId;

  beforeEach(async () => {
    reportId = await seedReport({
      device_uuid: DEVICE_A,
      latitude: PLAZA.latitude,
      longitude: PLAZA.longitude,
    });
  });

  it('registra una confirmación e incrementa confirmations_count', async () => {
    const res = await authed(
      request(app)
        .post(`/reports/${reportId}/validate`)
        .send({ deviceUUID: DEVICE_B, validationType: 'confirm' })
    );

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('validated');
    expect(res.body.confirmations).toBe(1);

    const row = await db.query(
      'SELECT confirmations_count, false_reports_count FROM reports WHERE id = $1',
      [reportId]
    );
    expect(row.rows[0].confirmations_count).toBe(1);
    expect(row.rows[0].false_reports_count).toBe(0);
  });

  it('registra un voto "false" e incrementa false_reports_count', async () => {
    const res = await authed(
      request(app)
        .post(`/reports/${reportId}/validate`)
        .send({ deviceUUID: DEVICE_B, validationType: 'false' })
    );

    expect(res.status).toBe(200);
    expect(res.body.falseReports).toBe(1);
  });

  it('rechaza voto duplicado del mismo device_uuid con 409', async () => {
    const first = await authed(
      request(app)
        .post(`/reports/${reportId}/validate`)
        .send({ deviceUUID: DEVICE_B, validationType: 'confirm' })
    );
    expect(first.status).toBe(200);

    const second = await authed(
      request(app)
        .post(`/reports/${reportId}/validate`)
        .send({ deviceUUID: DEVICE_B, validationType: 'confirm' })
    );
    expect(second.status).toBe(409);
    expect(second.body.error).toBe('already_voted');

    const row = await db.query(
      'SELECT confirmations_count FROM reports WHERE id = $1',
      [reportId]
    );
    expect(row.rows[0].confirmations_count).toBe(1);
  });

  it('permite votos de dispositivos distintos sobre el mismo reporte', async () => {
    await authed(
      request(app)
        .post(`/reports/${reportId}/validate`)
        .send({ deviceUUID: DEVICE_A, validationType: 'confirm' })
    );
    await authed(
      request(app)
        .post(`/reports/${reportId}/validate`)
        .send({ deviceUUID: DEVICE_B, validationType: 'false' })
    );

    const row = await db.query(
      'SELECT confirmations_count, false_reports_count FROM reports WHERE id = $1',
      [reportId]
    );
    expect(row.rows[0].confirmations_count).toBe(1);
    expect(row.rows[0].false_reports_count).toBe(1);
  });

  it('rechaza con 404 si el reporte no existe', async () => {
    const res = await authed(
      request(app)
        .post('/reports/00000000-0000-0000-0000-000000000000/validate')
        .send({ deviceUUID: DEVICE_B, validationType: 'confirm' })
    );
    expect(res.status).toBe(404);
  });

  it('rechaza con 400 si validationType no es confirm/false', async () => {
    const res = await authed(
      request(app)
        .post(`/reports/${reportId}/validate`)
        .send({ deviceUUID: DEVICE_B, validationType: 'maybe' })
    );
    expect(res.status).toBe(400);
  });

  describe('auto-resolución por votos "falso"', () => {
    const originalThreshold = process.env.AUTO_RESOLVE_FALSE_THRESHOLD;

    afterEach(() => {
      if (originalThreshold === undefined) {
        delete process.env.AUTO_RESOLVE_FALSE_THRESHOLD;
      } else {
        process.env.AUTO_RESOLVE_FALSE_THRESHOLD = originalThreshold;
      }
    });

    it('no resuelve el reporte con votos "falso" por debajo del umbral (default 3)', async () => {
      delete process.env.AUTO_RESOLVE_FALSE_THRESHOLD;
      await authed(
        request(app)
          .post(`/reports/${reportId}/validate`)
          .send({ deviceUUID: DEVICE_A, validationType: 'false' })
      );
      const res = await authed(
        request(app)
          .post(`/reports/${reportId}/validate`)
          .send({ deviceUUID: DEVICE_B, validationType: 'false' })
      );

      expect(res.status).toBe(200);
      expect(res.body.reportStatus).toBeUndefined();

      const row = await db.query('SELECT status FROM reports WHERE id = $1', [
        reportId,
      ]);
      expect(row.rows[0].status).toBe('active');
    });

    it('resuelve el reporte a status=false al alcanzar el umbral configurado', async () => {
      process.env.AUTO_RESOLVE_FALSE_THRESHOLD = '2';
      await authed(
        request(app)
          .post(`/reports/${reportId}/validate`)
          .send({ deviceUUID: DEVICE_A, validationType: 'false' })
      );
      const res = await authed(
        request(app)
          .post(`/reports/${reportId}/validate`)
          .send({ deviceUUID: DEVICE_B, validationType: 'false' })
      );

      expect(res.status).toBe(200);
      expect(res.body.falseReports).toBe(2);
      expect(res.body.reportStatus).toBe('false');

      const row = await db.query('SELECT status FROM reports WHERE id = $1', [
        reportId,
      ]);
      expect(row.rows[0].status).toBe('false');
    });

    it('un reporte auto-resuelto deja de aceptar nuevos votos (404)', async () => {
      process.env.AUTO_RESOLVE_FALSE_THRESHOLD = '1';
      const first = await authed(
        request(app)
          .post(`/reports/${reportId}/validate`)
          .send({ deviceUUID: DEVICE_A, validationType: 'false' })
      );
      expect(first.body.reportStatus).toBe('false');

      const second = await authed(
        request(app)
          .post(`/reports/${reportId}/validate`)
          .send({ deviceUUID: DEVICE_B, validationType: 'confirm' })
      );
      expect(second.status).toBe(404);
    });

    it('un reporte auto-resuelto ya no aparece en /reports/nearby', async () => {
      process.env.AUTO_RESOLVE_FALSE_THRESHOLD = '1';
      await authed(
        request(app)
          .post(`/reports/${reportId}/validate`)
          .send({ deviceUUID: DEVICE_A, validationType: 'false' })
      );

      const res = await authed(
        request(app).get('/reports/nearby').query({
          latitude: PLAZA.latitude,
          longitude: PLAZA.longitude,
          radiusMeters: 1000,
        })
      );
      expect(res.body.find((r) => r.id === reportId)).toBeUndefined();
    });
  });
});

describe('GET /reports/:id', () => {
  it('devuelve los detalles completos del reporte', async () => {
    const id = await seedReport({
      crime_type: 'extorsion',
      title: 'Llamada de extorsión',
      description: 'Recibí una llamada exigiendo Q5000',
      expires_at: null,
    });

    const res = await authed(request(app).get(`/reports/${id}`));

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.crimeType).toBe('extorsion');
    expect(res.body.title).toBe('Llamada de extorsión');
    expect(res.body.description).toBe('Recibí una llamada exigiendo Q5000');
    expect(res.body.expiresAt).toBeNull();
    expect(res.body.status).toBe('active');
    expect(res.body.confirmations).toBe(0);
    expect(res.body.falseReports).toBe(0);
  });

  it('devuelve 404 si el reporte no existe', async () => {
    const res = await authed(
      request(app).get('/reports/00000000-0000-0000-0000-000000000000')
    );
    expect(res.status).toBe(404);
  });

  it('devuelve 404 si el id no es un UUID válido', async () => {
    const res = await authed(request(app).get('/reports/no-es-un-uuid'));
    expect(res.status).toBe(404);
  });

  it('funciona sin X-API-Key (lectura pública para el sitio web)', async () => {
    const id = await seedReport({ crime_type: 'asalto' });
    const res = await request(app).get(`/reports/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
  });
});
