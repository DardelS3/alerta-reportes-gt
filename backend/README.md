# Reportar Robos GT — Backend

API backend para app móvil de reportes de delitos en tiempo real en Guatemala (MVP 1.0).

Reportes anónimos con geolocalización, validación comunitaria y mapa en vivo de incidentes cercanos.

## Stack

- Node.js + Express
- PostgreSQL + PostGIS (geolocalización)
- Socket.io (mapa en tiempo real, salas por geohash)
- API Key estática como autenticación inicial

## Estructura

```
.
├── src/
│   ├── routes/        # Routers de Express
│   ├── controllers/   # Lógica por endpoint
│   ├── db/            # Conexión y schema SQL
│   ├── jobs/          # Job de expiración → histórico anonimizado
│   ├── realtime.js    # Socket.io: salas geográficas por geohash
│   └── index.js       # Entrada del servidor (HTTP + WebSocket)
├── .env.example       # Plantilla de variables de entorno
└── package.json
```

## Setup

1. Copiar variables de entorno:
   ```bash
   cp .env.example .env
   # editar .env con credenciales reales
   ```

2. Instalar dependencias:
   ```bash
   npm install
   ```

3. Crear base de datos y aplicar schema (requiere PostgreSQL con PostGIS):
   ```bash
   createdb reportar_robos_gt
   npm run db:migrate
   ```

4. Levantar en modo desarrollo:
   ```bash
   npm run dev
   ```

5. Verificar:
   ```bash
   curl http://localhost:3000/health
   ```

## Endpoints (MVP 1.0)

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST   | `/reports`              | Crear un reporte |
| GET    | `/reports/nearby`       | Reportes cercanos por radio |
| POST   | `/reports/:id/validate` | Confirmar o marcar como falso |
| GET    | `/reports/:id`          | Detalles completos de un reporte |

Todas las rutas (excepto `/health`) requieren el header `X-API-Key`.

## Real-time (Socket.io)

El mismo puerto HTTP sirve WebSockets. El handshake requiere la API key:

```js
const socket = io(API_URL, { auth: { apiKey: API_KEY } });
```

| Evento | Dirección | Payload |
|--------|-----------|---------|
| `region:subscribe` | cliente → servidor | `{ latitude, longitude, latitudeDelta, longitudeDelta }` + ack `{ ok, cells }` |
| `report:created`   | servidor → cliente | Mismo shape que un item de `GET /reports/nearby` |

Cada cliente se une a las salas geohash que cubren su viewport (precisión
adaptativa 3–6, máx. 32 celdas). Un reporte nuevo se emite a las salas de su
ubicación en todas las precisiones; re-suscribirse abandona las salas previas.

## Delitos soportados

`asalto`, `robo_vehiculo`, `robo_moto`, `extorsion`.

## Estado

MVP 1.0 funcional: endpoints, expiración con histórico anonimizado y real-time
implementados y con tests (`npm test`, requiere Postgres del docker-compose).
Pendientes en `../BACKLOG.md`.
