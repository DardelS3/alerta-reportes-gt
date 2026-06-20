const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /health', () => {
  const originalApiKey = process.env.API_KEY;

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.API_KEY;
    } else {
      process.env.API_KEY = originalApiKey;
    }
  });

  it('responde 200 con status ok y timestamp ISO', async () => {
    const app = createApp();
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toEqual(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    );
  });

  it('no requiere API key aunque esté configurada', async () => {
    process.env.API_KEY = 'secret-test-key';
    const app = createApp();

    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
  });

  it('no requiere API key cuando API_KEY no está configurada', async () => {
    delete process.env.API_KEY;
    const app = createApp();

    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
  });
});
