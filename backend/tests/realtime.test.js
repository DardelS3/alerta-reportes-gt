const http = require('http');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');

const { createApp } = require('../src/app');
const {
  initRealtime,
  closeRealtime,
  cellsForRegion,
} = require('../src/realtime');
const db = require('../src/db/pool');
const { truncateAll } = require('./helpers/db');

const API_KEY = 'test-api-key';
// Plaza de la Constitución, Guatemala (centro de referencia)
const PLAZA = { latitude: 14.6415, longitude: -90.5133 };
const PLAZA_REGION = {
  ...PLAZA,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

let app;
let server;
let baseUrl;
const clients = [];

function connectClient(auth = undefined) {
  const socket = ioClient(baseUrl, {
    auth,
    transports: ['websocket'],
    reconnection: false,
  });
  clients.push(socket);
  return socket;
}

function waitFor(socket, event, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`timeout esperando evento "${event}"`)),
      timeoutMs
    );
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

// Suscribe y espera el ack del servidor (garantiza que el join ya ocurrió).
async function subscribe(socket, region) {
  const res = await socket.timeout(2000).emitWithAck('region:subscribe', region);
  expect(res.ok).toBe(true);
}

beforeAll(async () => {
  process.env.API_KEY = API_KEY;
  app = createApp();
  server = http.createServer(app);
  initRealtime(server);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

beforeEach(async () => {
  await truncateAll();
});

afterEach(() => {
  while (clients.length > 0) clients.pop().disconnect();
});

afterAll(async () => {
  await closeRealtime();
  await new Promise((resolve) => server.close(resolve));
  await db.closePool();
});

describe('conexión del socket (lectura pública)', () => {
  it('acepta conexiones sin ninguna auth', async () => {
    const socket = connectClient();
    await waitFor(socket, 'connect');
    expect(socket.connected).toBe(true);
  });

  it('acepta conexiones que igual mandan una API key (compatibilidad con mobile)', async () => {
    const socket = connectClient({ apiKey: API_KEY });
    await waitFor(socket, 'connect');
    expect(socket.connected).toBe(true);
  });
});

describe('report:created', () => {
  it('llega a un cliente suscrito a la región del reporte', async () => {
    const socket = connectClient();
    await waitFor(socket, 'connect');
    await subscribe(socket, PLAZA_REGION);

    const received = waitFor(socket, 'report:created');

    const res = await request(app)
      .post('/reports')
      .set('X-API-Key', API_KEY)
      .send({
        crimeType: 'asalto',
        title: 'Asalto sin arma',
        description: 'Frente a la plaza',
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        deviceUUID: 'device-rt-test',
      });
    expect(res.status).toBe(201);

    const report = await received;
    expect(report.id).toBe(res.body.reportId);
    expect(report.crimeType).toBe('asalto');
    expect(report.title).toBe('Asalto sin arma');
    expect(report.latitude).toBe(PLAZA.latitude);
    expect(report.longitude).toBe(PLAZA.longitude);
    expect(report.minutesAgo).toBe(0);
    expect(report.confirmations).toBe(0);
    expect(report.falseReports).toBe(0);
  });

  it('NO llega a un cliente suscrito a una región lejana', async () => {
    const nearSocket = connectClient();
    const farSocket = connectClient();
    await Promise.all([
      waitFor(nearSocket, 'connect'),
      waitFor(farSocket, 'connect'),
    ]);

    await subscribe(nearSocket, PLAZA_REGION);
    // Quetzaltenango, ~200 km de la capital.
    await subscribe(farSocket, {
      latitude: 14.8347,
      longitude: -91.5181,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05,
    });

    let farReceived = false;
    farSocket.on('report:created', () => {
      farReceived = true;
    });
    const nearReceived = waitFor(nearSocket, 'report:created');

    await request(app)
      .post('/reports')
      .set('X-API-Key', API_KEY)
      .send({
        crimeType: 'robo_moto',
        title: 'Robo de motocicleta',
        description: 'En el semáforo',
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        deviceUUID: 'device-rt-test',
      });

    await nearReceived;
    // Si el evento fuera a llegar al cliente lejano, ya habría llegado
    // (mismo servidor procesó el evento del cliente cercano).
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(farReceived).toBe(false);
  });

  it('re-suscribirse a otra región abandona las salas anteriores', async () => {
    const socket = connectClient();
    await waitFor(socket, 'connect');
    await subscribe(socket, PLAZA_REGION);
    // Se mueve a Quetzaltenango.
    await subscribe(socket, {
      latitude: 14.8347,
      longitude: -91.5181,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05,
    });

    let received = false;
    socket.on('report:created', () => {
      received = true;
    });

    await request(app)
      .post('/reports')
      .set('X-API-Key', API_KEY)
      .send({
        crimeType: 'extorsion',
        title: 'Llamada de extorsión',
        description: 'Número desconocido',
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        deviceUUID: 'device-rt-test',
      });

    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(received).toBe(false);
  });
});

describe('report:resolved', () => {
  const originalThreshold = process.env.AUTO_RESOLVE_FALSE_THRESHOLD;

  afterEach(() => {
    if (originalThreshold === undefined) {
      delete process.env.AUTO_RESOLVE_FALSE_THRESHOLD;
    } else {
      process.env.AUTO_RESOLVE_FALSE_THRESHOLD = originalThreshold;
    }
  });

  it('llega a un cliente suscrito cuando un reporte se auto-resuelve por votos "falso"', async () => {
    process.env.AUTO_RESOLVE_FALSE_THRESHOLD = '1';

    const socket = connectClient();
    await waitFor(socket, 'connect');
    await subscribe(socket, PLAZA_REGION);

    const created = await request(app)
      .post('/reports')
      .set('X-API-Key', API_KEY)
      .send({
        crimeType: 'asalto',
        title: 'Asalto sin arma',
        description: 'Frente a la plaza',
        latitude: PLAZA.latitude,
        longitude: PLAZA.longitude,
        deviceUUID: 'device-rt-resolved',
      });
    expect(created.status).toBe(201);

    const resolved = waitFor(socket, 'report:resolved');

    const validated = await request(app)
      .post(`/reports/${created.body.reportId}/validate`)
      .set('X-API-Key', API_KEY)
      .send({ deviceUUID: 'device-rt-voter', validationType: 'false' });
    expect(validated.status).toBe(200);
    expect(validated.body.reportStatus).toBe('false');

    const payload = await resolved;
    expect(payload.id).toBe(created.body.reportId);
  });
});

describe('cellsForRegion', () => {
  it('devuelve celdas que cubren la región con tope de 32', () => {
    const cells = cellsForRegion(PLAZA_REGION);
    expect(cells.length).toBeGreaterThan(0);
    expect(cells.length).toBeLessThanOrEqual(32);
  });

  it('devuelve [] para regiones inválidas', () => {
    expect(cellsForRegion(null)).toEqual([]);
    expect(cellsForRegion({})).toEqual([]);
    expect(
      cellsForRegion({
        latitude: 999,
        longitude: 0,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      })
    ).toEqual([]);
    expect(
      cellsForRegion({
        latitude: 14,
        longitude: -90,
        latitudeDelta: 0,
        longitudeDelta: 0.1,
      })
    ).toEqual([]);
  });

  it('una región gigante no excede el tope de celdas', () => {
    const cells = cellsForRegion({
      latitude: 15.5,
      longitude: -90.25,
      latitudeDelta: 4, // toda Guatemala
      longitudeDelta: 3,
    });
    expect(cells.length).toBeGreaterThan(0);
    expect(cells.length).toBeLessThanOrEqual(32);
  });
});
