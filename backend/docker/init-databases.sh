#!/bin/bash
set -e

echo "Creando base de datos de tests..."
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<-EOSQL
  CREATE DATABASE reportar_robos_gt_test;
EOSQL

for DB in "$POSTGRES_DB" reportar_robos_gt_test; do
  echo "Aplicando schema a $DB..."
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$DB" -f /tmp/schema.sql
done

echo "Init completado."
