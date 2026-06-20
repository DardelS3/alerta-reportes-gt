require('dotenv').config();

const http = require('http');

const { createApp } = require('./app');
const { initRealtime } = require('./realtime');
const { startExpirationJob } = require('./jobs/expireReports');

const PORT = process.env.PORT || 3000;
const EXPIRE_INTERVAL_MS =
  Number(process.env.EXPIRE_INTERVAL_MS) || 5 * 60 * 1000;

const app = createApp();
const server = http.createServer(app);
initRealtime(server);
startExpirationJob(EXPIRE_INTERVAL_MS);

server.listen(PORT, () => {
  console.log(`API + Socket.io escuchando en http://localhost:${PORT}`);
  console.log(`Job de expiración corre cada ${EXPIRE_INTERVAL_MS / 1000}s`);
});
