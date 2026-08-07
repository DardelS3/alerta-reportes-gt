const express = require('express');
const cors = require('cors');

// Lecturas públicas: el mapa web las consume sin X-API-Key para no tener que
// incrustar en el bundle del navegador una key que también autoriza crear
// reportes y votar. El chequeo de método es lo que evita que esto se cuele
// para POST /reports/:id/validate, que comparte el mismo patrón de path.
function isPublicRead(req) {
  if (req.method !== 'GET') return false;
  if (req.path === '/reports/nearby') return true;
  if (/^\/reports\/[^/]+$/.test(req.path)) return true;
  return false;
}

function createApp() {
  const app = express();

  const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : true;

  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.use((req, res, next) => {
    if (req.path === '/health' || isPublicRead(req)) return next();
    const apiKey = req.header('X-API-Key');
    if (!process.env.API_KEY || apiKey !== process.env.API_KEY) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    next();
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/reports', require('./routes/reports'));

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
  });

  return app;
}

module.exports = { createApp };
