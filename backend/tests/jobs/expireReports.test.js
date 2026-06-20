const db = require('../../src/db/pool');
const { expireReports } = require('../../src/jobs/expireReports');
const { truncateAll, seedReport } = require('../helpers/db');

const PLAZA = { latitude: 14.6415, longitude: -90.5133 };

beforeEach(async () => {
  await truncateAll();
});

afterAll(async () => {
  await db.closePool();
});

async function seedExpired(overrides = {}) {
  return seedReport({
    expires_at: new Date(Date.now() - 60 * 60 * 1000), // 1h en el pasado
    ...overrides,
  });
}

describe('expireReports()', () => {
  it('mueve reportes vencidos a reports_historical y los borra de reports', async () => {
    const id = await seedExpired({ device_uuid: 'device-x', crime_type: 'asalto' });

    const moved = await expireReports();
    expect(moved).toBe(1);

    const live = await db.query('SELECT id FROM reports WHERE id = $1', [id]);
    expect(live.rowCount).toBe(0);

    const hist = await db.query(
      'SELECT * FROM reports_historical WHERE id = $1',
      [id]
    );
    expect(hist.rowCount).toBe(1);
    expect(hist.rows[0].crime_type).toBe('asalto');
  });

  it('NO persiste device_uuid en reports_historical (anonimización)', async () => {
    await seedExpired({ device_uuid: 'device-secreto' });
    await expireReports();

    const cols = await db.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'reports_historical'`
    );
    const names = cols.rows.map((r) => r.column_name);
    expect(names).not.toContain('device_uuid');

    const hist = await db.query('SELECT * FROM reports_historical LIMIT 1');
    expect(hist.rows[0]).not.toHaveProperty('device_uuid');
  });

  it('preserva contadores finales (confirmations / false_reports)', async () => {
    const id = await seedExpired();
    await db.query(
      `UPDATE reports SET confirmations_count = 12, false_reports_count = 3 WHERE id = $1`,
      [id]
    );

    await expireReports();

    const hist = await db.query(
      'SELECT final_confirmations, final_false_reports FROM reports_historical WHERE id = $1',
      [id]
    );
    expect(hist.rows[0].final_confirmations).toBe(12);
    expect(hist.rows[0].final_false_reports).toBe(3);
  });

  it('preserva ubicación y created_at originales', async () => {
    const originalCreatedAt = new Date(Date.now() - 5 * 60 * 60 * 1000);
    const id = await seedExpired({
      latitude: 14.5,
      longitude: -90.6,
    });
    // Forzamos created_at hacia el pasado para verificar que se preserva tal cual
    await db.query(`UPDATE reports SET created_at = $1 WHERE id = $2`, [
      originalCreatedAt,
      id,
    ]);

    await expireReports();

    const hist = await db.query(
      'SELECT latitude, longitude, created_at FROM reports_historical WHERE id = $1',
      [id]
    );
    expect(Number(hist.rows[0].latitude)).toBeCloseTo(14.5, 4);
    expect(Number(hist.rows[0].longitude)).toBeCloseTo(-90.6, 4);
    expect(new Date(hist.rows[0].created_at).getTime()).toBe(
      originalCreatedAt.getTime()
    );
  });

  it('NO mueve reportes persistentes (expires_at = NULL, ej. extorsión)', async () => {
    const id = await seedReport({
      crime_type: 'extorsion',
      expires_at: null,
      latitude: PLAZA.latitude,
      longitude: PLAZA.longitude,
    });

    const moved = await expireReports();
    expect(moved).toBe(0);

    const live = await db.query('SELECT id FROM reports WHERE id = $1', [id]);
    expect(live.rowCount).toBe(1);

    const hist = await db.query('SELECT count(*)::int AS c FROM reports_historical');
    expect(hist.rows[0].c).toBe(0);
  });

  it('NO mueve reportes vigentes (expires_at en el futuro)', async () => {
    const id = await seedReport({
      expires_at: new Date(Date.now() + 60 * 60 * 1000),
    });

    const moved = await expireReports();
    expect(moved).toBe(0);

    const live = await db.query('SELECT id FROM reports WHERE id = $1', [id]);
    expect(live.rowCount).toBe(1);
  });

  it('NO mueve reportes con status != active', async () => {
    const id = await seedExpired();
    await db.query(`UPDATE reports SET status = 'resolved' WHERE id = $1`, [id]);

    const moved = await expireReports();
    expect(moved).toBe(0);
  });

  it('borra validaciones asociadas vía ON DELETE CASCADE', async () => {
    const id = await seedExpired();
    await db.query(
      `INSERT INTO validations (report_id, device_uuid, validation_type) VALUES ($1, $2, $3)`,
      [id, 'voter-1', 'confirm']
    );
    await db.query(
      `INSERT INTO validations (report_id, device_uuid, validation_type) VALUES ($1, $2, $3)`,
      [id, 'voter-2', 'false']
    );

    await expireReports();

    const remainingVotes = await db.query(
      'SELECT count(*)::int AS c FROM validations WHERE report_id = $1',
      [id]
    );
    expect(remainingVotes.rows[0].c).toBe(0);
  });

  it('procesa múltiples reportes en una sola corrida', async () => {
    await seedExpired({ device_uuid: 'd1' });
    await seedExpired({ device_uuid: 'd2', crime_type: 'robo_moto' });
    await seedExpired({ device_uuid: 'd3', crime_type: 'robo_vehiculo' });
    // Uno persistente que NO debe moverse
    await seedReport({ crime_type: 'extorsion', expires_at: null });

    const moved = await expireReports();
    expect(moved).toBe(3);

    const live = await db.query('SELECT count(*)::int AS c FROM reports');
    expect(live.rows[0].c).toBe(1);

    const hist = await db.query('SELECT count(*)::int AS c FROM reports_historical');
    expect(hist.rows[0].c).toBe(3);
  });

  it('es idempotente: una segunda corrida con los mismos datos devuelve 0', async () => {
    await seedExpired();
    expect(await expireReports()).toBe(1);
    expect(await expireReports()).toBe(0);
  });
});
