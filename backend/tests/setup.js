// Carga variables de entorno desde .env antes de cualquier require de la app.
require('dotenv').config();

// Fuerza NODE_ENV=test para que el pool use TEST_DATABASE_URL.
process.env.NODE_ENV = 'test';

// API key determinista para los tests que la requieran.
if (!process.env.API_KEY) {
  process.env.API_KEY = 'test-api-key';
}
