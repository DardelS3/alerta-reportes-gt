const { Server } = require('socket.io');
const geohash = require('ngeohash');

// Salas geográficas por geohash. Un reporte se emite a las salas de todas
// las precisiones; cada cliente se une a UNA precisión elegida según el
// tamaño de su viewport (más zoom = celdas más finas).
//   p3 ≈ 156×156 km · p4 ≈ 39×19.5 km · p5 ≈ 4.9×4.9 km · p6 ≈ 1.2×0.6 km
const PRECISIONS = [3, 4, 5, 6];
const MAX_CELLS = 32; // tope de salas por cliente

let io = null;

function roomName(hash) {
  return `geo:${hash}`;
}

// Celdas geohash que cubren el viewport, con la precisión más fina que no
// exceda MAX_CELLS. Devuelve [] si la región es inválida.
function cellsForRegion(region) {
  if (
    !region ||
    typeof region.latitude !== 'number' ||
    typeof region.longitude !== 'number' ||
    typeof region.latitudeDelta !== 'number' ||
    typeof region.longitudeDelta !== 'number' ||
    !Number.isFinite(region.latitude) ||
    !Number.isFinite(region.longitude) ||
    region.latitude < -90 ||
    region.latitude > 90 ||
    region.longitude < -180 ||
    region.longitude > 180 ||
    region.latitudeDelta <= 0 ||
    region.longitudeDelta <= 0
  ) {
    return [];
  }

  const minLat = Math.max(-90, region.latitude - region.latitudeDelta / 2);
  const maxLat = Math.min(90, region.latitude + region.latitudeDelta / 2);
  const minLon = Math.max(-180, region.longitude - region.longitudeDelta / 2);
  const maxLon = Math.min(180, region.longitude + region.longitudeDelta / 2);

  for (let i = PRECISIONS.length - 1; i >= 0; i--) {
    const cells = geohash.bboxes(minLat, minLon, maxLat, maxLon, PRECISIONS[i]);
    if (cells.length <= MAX_CELLS) return cells;
  }
  // Viewport gigante: una sola celda en la precisión más gruesa.
  return [geohash.encode(region.latitude, region.longitude, PRECISIONS[0])];
}

function initRealtime(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  io.use((socket, next) => {
    const apiKey = socket.handshake.auth?.apiKey;
    if (!process.env.API_KEY || apiKey !== process.env.API_KEY) {
      return next(new Error('unauthorized'));
    }
    next();
  });

  io.on('connection', (socket) => {
    socket.on('region:subscribe', (region, ack) => {
      const cells = cellsForRegion(region);
      if (cells.length === 0) {
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }

      for (const room of socket.rooms) {
        if (room.startsWith('geo:')) socket.leave(room);
      }
      for (const cell of cells) {
        socket.join(roomName(cell));
      }
      if (typeof ack === 'function') ack({ ok: true, cells: cells.length });
    });
  });

  return io;
}

// Emite un reporte nuevo a las salas geohash de su ubicación, en todas las
// precisiones. No-op si Socket.io no está inicializado (ej. tests de API).
function emitReportCreated(report) {
  if (!io) return;
  const rooms = PRECISIONS.map((p) =>
    roomName(geohash.encode(report.latitude, report.longitude, p))
  );
  io.to(rooms).emit('report:created', report);
}

// Emite que un reporte se retiró del mapa en vivo (ej. auto-resuelto como
// falso). Mismo esquema de salas que emitReportCreated.
function emitReportResolved(report) {
  if (!io) return;
  const rooms = PRECISIONS.map((p) =>
    roomName(geohash.encode(report.latitude, report.longitude, p))
  );
  io.to(rooms).emit('report:resolved', { id: report.id });
}

async function closeRealtime() {
  if (!io) return;
  await io.close();
  io = null;
}

module.exports = {
  initRealtime,
  emitReportCreated,
  emitReportResolved,
  closeRealtime,
  cellsForRegion,
};
