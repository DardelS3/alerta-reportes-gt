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
});
