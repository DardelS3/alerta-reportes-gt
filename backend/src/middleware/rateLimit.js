const rateLimit = require('express-rate-limit');

// Límites por IP (la API key es estática y compartida por todos los clientes,
// así que no sirve para distinguir abusadores; deviceUUID lo manda el propio
// cliente sin verificación, así que tampoco es confiable). IP es lo único que
// el servidor puede usar sin depender del cliente.
//
// Los defaults son generosos a propósito: en Guatemala es común que muchos
// usuarios de un mismo carrier móvil compartan IP (CGNAT), así que un límite
// agresivo bloquearía gente real. El objetivo es frenar un bot haciendo
// cientos de requests, no policiar el uso normal.
const DEFAULT_REPORTS_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_REPORTS_MAX = 20;
const DEFAULT_VALIDATE_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_VALIDATE_MAX = 60;

function intFromEnv(name, fallback) {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function buildLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'rate_limited', details: [message] },
  });
}

// Construidos de forma perezosa (no en el require top-level) para que las
// env vars puedan cambiarse entre creaciones de app en los tests.
function reportsCreateLimiter() {
  return buildLimiter({
    windowMs: intFromEnv('RATE_LIMIT_REPORTS_WINDOW_MS', DEFAULT_REPORTS_WINDOW_MS),
    limit: intFromEnv('RATE_LIMIT_REPORTS_MAX', DEFAULT_REPORTS_MAX),
    message: 'Demasiados reportes creados desde esta red, intentá de nuevo más tarde',
  });
}

function validateLimiter() {
  return buildLimiter({
    windowMs: intFromEnv('RATE_LIMIT_VALIDATE_WINDOW_MS', DEFAULT_VALIDATE_WINDOW_MS),
    limit: intFromEnv('RATE_LIMIT_VALIDATE_MAX', DEFAULT_VALIDATE_MAX),
    message: 'Demasiadas validaciones desde esta red, intentá de nuevo más tarde',
  });
}

module.exports = { reportsCreateLimiter, validateLimiter };
