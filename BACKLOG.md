# Backlog — Reportar Robos GT

Pendientes acumulados durante el desarrollo. Ordenados por urgencia aproximada, no por dificultad.

## Backend

### Auto-resolución de reportes falsos — ✅ implementado (2026-08-06)
- `AUTO_RESOLVE_FALSE_THRESHOLD` (default 3): al alcanzar ese número de votos
  "falso", el reporte pasa a `status='false'` en la misma transacción que
  registra el voto (`controllers/reports.js`). Deja de aparecer en
  `/reports/nearby` y de aceptar nuevos votos (404).
- Se emite `report:resolved` por Socket.io a las salas geohash de su
  ubicación para que el mapa en vivo quite el pin sin esperar un refetch.
- Cierra el vector donde un reporte con muchos votos "falso" seguía visible
  igual que uno legítimo hasta que expiraba por tiempo.

### Rate limiting — ✅ implementado (2026-08-06)
- `express-rate-limit` por IP en `POST /reports` y `POST /reports/:id/validate`
  (`src/middleware/rateLimit.js`), configurable con `RATE_LIMIT_*` en `.env`.
  Defaults generosos a propósito (20 reportes / 60 validaciones por 15 min)
  por el CGNAT de los carriers móviles en Guatemala — el objetivo es frenar
  un bot, no bloquear usuarios reales que comparten IP.
- Limitación conocida: como la API key es estática y `deviceUUID` lo manda el
  cliente sin verificación server-side, IP es lo único confiable para este
  control hoy. Cuando se migre a auth por dispositivo (JWT, ver abajo), vale
  la pena revisar si conviene limitar también por identidad autenticada.

### Real-time del mapa — ✅ implementado (2026-06-09)
- Socket.io sobre el mismo servidor HTTP (`src/realtime.js`), auth por API key en el handshake.
- `POST /reports` emite `report:created` (shape de `GET /reports/nearby`) a salas geohash.
- Salas: el cliente manda `region:subscribe` con su viewport; el server lo cubre con celdas geohash de precisión adaptativa 3–6 (máx. 32 celdas, lib `ngeohash`). El reporte se emite a las salas de su ubicación en las 4 precisiones.
- Mobile: singleton en `src/lib/socket.ts`; el mapa se re-suscribe en cada cambio de región y agrega pines en vivo (dedupe por id).
- Pendiente derivado: emitir también `report:validated` para actualizar contadores en vivo (hoy solo se actualizan al reabrir el detalle).

### CI/CD
- GitHub Actions con dos jobs: `test` (corre `npm test` contra Postgres en service container) y `build` (build de imagen + push a ECR/Docker Hub al merge a `main`).
- Plantilla mínima: workflow disparado en PR + push a main.

### Infraestructura
- Terraform o CDK para definir: VPC, EC2 (t4g.micro/small Graviton), RDS Postgres+PostGIS, security groups, Route 53.
- Por ahora todo se puede hacer manual en la consola de AWS para el MVP, pero documentar IaC antes de cualquier cambio post-lanzamiento.
- **Multi-arch image build:** la imagen actual es solo amd64 (la arquitectura local). Para deploy a Graviton hay que usar `docker buildx --platform linux/arm64,linux/amd64`.

### Secrets management
- Hoy `API_KEY` vive en `.env` / variables de entorno del compose. Para producción mover a AWS Secrets Manager o SSM Parameter Store, e inyectar en el task definition de ECS / user data de EC2.
- Rotar `API_KEY` periódicamente cuando se migre a JWT en Release 1.1.

### Observabilidad
- Logs actualmente van a `stdout` (capturados por Docker → CloudWatch).
- Falta: métricas custom (reportes/minuto, latencia de queries PostGIS), alertas (RDS connection pool exhaustion, job de expiración fallando).
- CloudWatch Logs Insights queries para tendencias de uso.

### Backup y disaster recovery
- RDS automated backups (7 días por default). Definir RPO/RTO explícito.
- Snapshot manual antes de cada migración de schema.

### Operaciones del job de expiración
- Idempotente y probado, pero corre dentro del proceso del API. Si la app escala a múltiples instancias, todas corren el job simultáneamente.
- Mitigaciones: advisory lock de Postgres (`pg_try_advisory_lock`) al inicio del tick, o mover el job a un Lambda/EventBridge externo.

## Decisiones técnicas ya tomadas (anotar para no debatirlas de nuevo)

- **`TIMESTAMPTZ` en todas las columnas de tiempo.** El intento inicial con `TIMESTAMP` rompió por conversiones de timezone implícitas al comparar con `NOW()`. Mantener TIMESTAMPTZ en cualquier schema futuro.
- **Índice parcial `idx_reports_active_expiring`** sobre `(expires_at) WHERE status='active' AND expires_at IS NOT NULL`. El planner ya lo usa con 1000+ filas (Bitmap Index Scan verificado).
- **Profile-based docker-compose.** Default: solo postgres (para dev con `npm run dev`). Profile `fullstack`: postgres + backend production-like en un comando.
- **EC2 sobre Serverless para el MVP.** Análisis de costos hecho: empate hasta Release 1.2 (~$120/mes ambos), EC2 ~15% más barato en Release 2.0. Decisivo: Socket.io funciona out-of-the-box en EC2, y el dev local es idéntico a producción.
- **Imagen oficial PostGIS no tiene ARM64.** Usamos `imresamu/postgis:17-3.5` (community fork multi-arch). Para producción en RDS esto no aplica (RDS PostgreSQL trae PostGIS).

## Frontend (mobile)

### Hecho
- Mapa en vivo (Google Maps + socket), formulario de reporte, detalle con validación, device UUID.
- Pantalla de bienvenida (2026-06-09): solo en la primera apertura, detectada con flag `onboarded_v1` en SecureStore. Implementada con rutas protegidas de expo-router (`Stack.Protected` en `_layout.tsx`): al completar el onboarding el guard se invierte y el router redirige solo al mapa. Pide el permiso de GPS con contexto antes de llegar al mapa. Para volver a verla: reinstalar la app o borrar la key `onboarded_v1` de SecureStore.
- Recorrido inicial sobre el mapa (2026-06-09): coach-marks de 3 pasos (`src/components/MapTour.tsx`) — leyenda de colores por delito, botón + de reportar, controles de ubicación. Flag propio `map_tour_v1` (separado del onboarding para que usuarios existentes también lo vean una vez). Las posiciones de los controles viven en `MAP_UI` y las comparten el mapa y las réplicas del tour. Se puede saltar; tocar el overlay avanza.

### Alertas de proximidad
- ✅ Alerta in-app (2026-06-10): banner animado + vibración cuando llega un `report:created` por socket a la zona visible (`src/components/NewReportAlert.tsx`). Tocarlo abre el detalle; se auto-cierra a los 6s; si llega otro reporte se reemplaza el contenido. Permiso `VIBRATE` agregado en app.json.
- ⏳ Push notifications (app cerrada/background): el socket solo vive en foreground, así que esto requiere infraestructura aparte — tabla de push tokens por device/zona en el backend, registro del token desde la app, envío vía Expo Push API al crear reportes. Además NO se puede probar en Expo Go Android (sin soporte de push desde SDK 53): requiere development build. Hacerlo post-MVP o como cierre del MVP si se considera imprescindible.
- **Decisión tomada:** el permiso de notificaciones NO se pide en la bienvenida todavía — iOS solo deja preguntar una vez y la feature que lo usa (push) aún no existe. Agregarlo al flujo (con pantalla de contexto) cuando las push existan. La alerta in-app no necesita permiso (la vibración es permiso de manifest, no de runtime).
