const request = require('supertest');
const { createApp } = require('../src/app');

describe('Middleware de API key', () => {
  const originalApiKey = process.env.API_KEY;

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.API_KEY;
    } else {
      process.env.API_KEY = originalApiKey;
    }
  });

  it('rechaza con 401 cuando no se envía el header X-API-Key', async () => {
    process.env.API_KEY = 'secret-test-key';
    const app = createApp();

    const res = await request(app).get('/ruta-cualquiera');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'unauthorized' });
  });

  it('rechaza con 401 cuando la API key es incorrecta', async () => {
    process.env.API_KEY = 'secret-test-key';
    const app = createApp();

    const res = await request(app)
      .get('/ruta-cualquiera')
      .set('X-API-Key', 'wrong-key');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'unauthorized' });
  });

  it('rechaza con 401 cuando API_KEY no está configurada (fail-closed)', async () => {
    delete process.env.API_KEY;
    const app = createApp();

    const res = await request(app)
      .get('/ruta-cualquiera')
      .set('X-API-Key', 'cualquier-key');

    expect(res.status).toBe(401);
  });

  it('permite el request cuando la API key es correcta (404 porque la ruta no existe)', async () => {
    process.env.API_KEY = 'secret-test-key';
    const app = createApp();

    const res = await request(app)
      .get('/ruta-inexistente-aaa')
      .set('X-API-Key', 'secret-test-key');

    expect(res.status).toBe(404);
  });

  it('permite GET /reports/nearby sin X-API-Key (lectura pública para el sitio web)', async () => {
    process.env.API_KEY = 'secret-test-key';
    const app = createApp();

    const res = await request(app).get('/reports/nearby').query({
      latitude: 14.6415,
      longitude: -90.5133,
      radiusMeters: 1000,
    });

    expect(res.status).not.toBe(401);
  });

  it('permite GET /reports/:id sin X-API-Key (lectura pública para el sitio web)', async () => {
    process.env.API_KEY = 'secret-test-key';
    const app = createApp();

    const res = await request(app).get(
      '/reports/00000000-0000-0000-0000-000000000000'
    );

    expect(res.status).not.toBe(401);
  });

  it('sigue rechazando POST /reports sin X-API-Key aunque las lecturas sean públicas', async () => {
    process.env.API_KEY = 'secret-test-key';
    const app = createApp();

    const res = await request(app).post('/reports').send({});
    expect(res.status).toBe(401);
  });

  it('sigue rechazando POST /reports/:id/validate sin X-API-Key aunque las lecturas sean públicas', async () => {
    process.env.API_KEY = 'secret-test-key';
    const app = createApp();

    const res = await request(app)
      .post('/reports/00000000-0000-0000-0000-000000000000/validate')
      .send({});
    expect(res.status).toBe(401);
  });
});
