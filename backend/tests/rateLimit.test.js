// Límites bajos configurados ANTES de requerir la app: el rate limiter se
// construye una sola vez al cargar routes/reports.js (ver
// src/middleware/rateLimit.js), así que las env vars deben existir antes del
// primer require. Este archivo corre en su propio proceso/módulo de Jest, así
// que no afecta los defaults usados por los demás archivos de test.
process.env.RATE_LIMIT_REPORTS_MAX = '2';
process.env.RATE_LIMIT_REPORTS_WINDOW_MS = '60000';
process.env.RATE_LIMIT_VALIDATE_MAX = '2';
process.env.RATE_LIMIT_VALIDATE_WINDOW_MS = '60000';

const request = require('supertest');
const { createApp } = require('../src/app');
const db = require('../src/db/pool');
const { truncateAll, seedReport } = require('./helpers/db');

const API_KEY = 'test-api-key';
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

const validBody = {
  crimeType: 'asalto',
  title: 'Asalto sin arma',
  description: 'Ocurrió en la esquina',
  latitude: PLAZA.latitude,
  longitude: PLAZA.longitude,
  deviceUUID: 'device-rl-test',
};

describe('Rate limiting — POST /reports (límite=2 configurado por env)', () => {
  it('los pedidos sin API key no consumen cupo, y bloquea con 429 al superar el límite real', async () => {
    // Rechazados por auth antes de llegar al limiter: no deben contar.
    for (let i = 0; i < 5; i++) {
      const res = await request(app).post('/reports').send(validBody);
      expect(res.status).toBe(401);
    }

    const first = await authed(request(app).post('/reports')).send(validBody);
    expect(first.status).toBe(201);

    const second = await authed(request(app).post('/reports')).send(validBody);
    expect(second.status).toBe(201);

    const third = await authed(request(app).post('/reports')).send(validBody);
    expect(third.status).toBe(429);
    expect(third.body.error).toBe('rate_limited');
    expect(third.headers['ratelimit-limit']).toBe('2');
  });
});

describe('Rate limiting — POST /reports/:id/validate (límite=2 configurado por env)', () => {
  it('bloquea con 429 al superar el límite, con contador independiente del de creación', async () => {
    const reportId = await seedReport({
      latitude: PLAZA.latitude,
      longitude: PLAZA.longitude,
    });

    // El límite de POST /reports ya se agotó en el describe anterior, dentro
    // del mismo proceso de test. Que estas dos primeras validaciones pasen
    // confirma que /validate tiene su propio contador.
    const first = await authed(
      request(app).post(`/reports/${reportId}/validate`)
    ).send({ deviceUUID: 'device-rl-a', validationType: 'confirm' });
    expect(first.status).toBe(200);

    const second = await authed(
      request(app).post(`/reports/${reportId}/validate`)
    ).send({ deviceUUID: 'device-rl-b', validationType: 'confirm' });
    expect(second.status).toBe(200);

    const third = await authed(
      request(app).post(`/reports/${reportId}/validate`)
    ).send({ deviceUUID: 'device-rl-c', validationType: 'confirm' });
    expect(third.status).toBe(429);
    expect(third.body.error).toBe('rate_limited');
  });
});
