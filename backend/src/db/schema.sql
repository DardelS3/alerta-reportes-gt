-- Schema MVP 1.0 — Reportar Robos GT
-- Requiere extensiones PostGIS / earthdistance.

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS cube;
CREATE EXTENSION IF NOT EXISTS earthdistance;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Reportes activos (capa en vivo)
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  device_uuid VARCHAR(255) NOT NULL,
  crime_type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description VARCHAR(500) NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  gps_accuracy DECIMAL(10, 2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  confirmations_count INT DEFAULT 0,
  false_reports_count INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'active',

  CONSTRAINT check_status CHECK (status IN ('active', 'resolved', 'false')),
  CONSTRAINT check_crime_type CHECK (crime_type IN ('asalto', 'robo_vehiculo', 'robo_moto', 'extorsion'))
);

CREATE INDEX IF NOT EXISTS idx_reports_location
  ON reports USING GIST (ll_to_earth(latitude, longitude));
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_expires_at ON reports(expires_at);

-- Índice parcial usado por el job de expiración: solo indexa los reportes
-- que el job puede mover (activos y con fecha de expiración no nula).
-- Mantiene el índice mucho más chico que el general sobre expires_at.
CREATE INDEX IF NOT EXISTS idx_reports_active_expiring
  ON reports(expires_at)
  WHERE status = 'active' AND expires_at IS NOT NULL;

-- Validaciones (un usuario solo puede votar una vez por reporte)
CREATE TABLE IF NOT EXISTS validations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  device_uuid VARCHAR(255) NOT NULL,
  validation_type VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT check_validation CHECK (validation_type IN ('confirm', 'false')),
  CONSTRAINT unique_validation UNIQUE(report_id, device_uuid)
);

CREATE INDEX IF NOT EXISTS idx_validations_report_id ON validations(report_id);

-- Histórico anonimizado (sin device_uuid)
CREATE TABLE IF NOT EXISTS reports_historical (
  id UUID PRIMARY KEY,
  crime_type VARCHAR(50) NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  final_confirmations INT,
  final_false_reports INT
);

CREATE INDEX IF NOT EXISTS idx_historical_location
  ON reports_historical USING GIST (ll_to_earth(latitude, longitude));
CREATE INDEX IF NOT EXISTS idx_historical_created_at ON reports_historical(created_at);
