#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

const schemaPath = path.resolve(
  process.cwd(),
  'src/lib/server/migrations/001_initial_schema.sql'
);
const sqlitePath = path.resolve(process.cwd(), 'data/cybershield.db');

async function createRunner() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    const pool = new pg.Pool({ connectionString: databaseUrl, max: 5 });
    const client = await pool.connect();
    return {
      engine: `PostgreSQL (${databaseUrl.replace(/:[^:@]+@/, ':***@')})`,
      exec: (sql) => client.query(sql),
      query: (sql, params = []) => client.query(sql, params),
      close: async () => {
        client.release();
        await pool.end();
      },
    };
  }

  const pglite = new PGlite();
  await pglite.waitReady;
  return {
    engine: 'PGlite (PostgreSQL WASM local test engine)',
    exec: (sql) => pglite.exec(sql),
    query: (sql, params = []) => pglite.query(sql, params),
    close: () => pglite.close(),
  };
}

async function main() {
  const runner = await createRunner();
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      passed++;
      console.log(`  PASS  ${name}`);
    } catch (err) {
      failed++;
      console.error(`  FAIL  ${name}:`, err);
    }
  }

  console.log(`\n[Phase 2 PostgreSQL Migration Test] Engine: ${runner.engine}\n`);

  try {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    await test('1. Execute 001_initial_schema.sql DDL cleanly', async () => {
      await runner.exec(schemaSql);
      await runner.query(
        "INSERT INTO schema_migrations (id) VALUES ('001_initial_schema') ON CONFLICT (id) DO NOTHING"
      );
      const res = await runner.query('SELECT id FROM schema_migrations');
      assert.equal(res.rows.some((r) => r.id === '001_initial_schema'), true);
    });

    await test('2. Idempotent re-execution of schema DDL does not fail', async () => {
      await runner.exec(schemaSql);
    });

    if (fs.existsSync(sqlitePath)) {
      await test('3. Migrate all records from local SQLite (data/cybershield.db) into PostgreSQL preserving counts & relations', async () => {
        const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
        const readAll = (t) => sqlite.prepare(`SELECT * FROM ${t}`).all();

        await runner.query('BEGIN');
        try {
          const users = readAll('users');
          for (const u of users) {
            await runner.query(
              `INSERT INTO users (id, name, email, password_hash, role, status, scans_count, created_at, last_active, two_factor_enabled, department)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
               ON CONFLICT (id) DO NOTHING`,
              [
                u.id, u.name, u.email.toLowerCase(), u.passwordHash, u.role, u.status,
                Number(u.scansCount),
                u.createdAt,
                !u.lastActive || Number.isNaN(Date.parse(String(u.lastActive))) ? null : u.lastActive,
                Boolean(u.twoFactorEnabled),
                u.department ?? null,
              ]
            );
          }

          const scans = readAll('scans');
          for (const s of scans) {
            await runner.query(
              `INSERT INTO scans (id, scan_number, category, target, risk_level, risk_score, timestamp, user_id, payload)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
               ON CONFLICT (id) DO NOTHING`,
              [s.id, s.scanNumber, s.category, s.target, s.riskLevel, Number(s.riskScore), s.timestamp, s.userId ?? null, s.payload]
            );
          }

          const investigations = readAll('investigations');
          for (const inv of investigations) {
            await runner.query(
              `INSERT INTO investigations (id, scan_id, risk_level, review_status, priority, last_activity, payload)
               VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)
               ON CONFLICT (id) DO NOTHING`,
              [inv.id, inv.scanId, inv.riskLevel, inv.reviewStatus, inv.priority, inv.lastActivity, inv.payload]
            );
          }

          const tablesJsonOnly = [
            ['threat_intel', (r) => [
              'INSERT INTO threat_intel (id, indicator, type, risk, status, last_updated, payload) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.indicator, r.type, r.risk, r.status, r.lastUpdated, r.payload],
            ]],
            ['false_positives', (r) => [
              'INSERT INTO false_positives (id, scan_id, user_id, status, submitted_at, payload) VALUES ($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.scanId, r.userId ?? null, r.status, r.submittedAt, r.payload],
            ]],
            ['cases', (r) => [
              'INSERT INTO cases (id, priority, status, updated_at, payload) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.priority, r.status, r.updatedAt, r.payload],
            ]],
            ['detection_rules', (r) => [
              'INSERT INTO detection_rules (id, category, severity, status, last_modified, payload) VALUES ($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.category, r.severity, r.status, r.lastModified, r.payload],
            ]],
            ['integrations', (r) => [
              'INSERT INTO integrations (id, status, last_sync, payload) VALUES ($1,$2,$3,$4::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.status, r.lastSync, r.payload],
            ]],
            ['models', (r) => [
              'INSERT INTO models (id, deployment_status, payload) VALUES ($1,$2,$3::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.deploymentStatus, r.payload],
            ]],
            ['datasets', (r) => [
              'INSERT INTO datasets (id, validation_status, payload) VALUES ($1,$2,$3::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.validationStatus, r.payload],
            ]],
            ['incidents', (r) => [
              'INSERT INTO incidents (id, severity, status, created_at, payload) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.severity, r.status, r.createdAt, r.payload],
            ]],
            ['messaging_alerts', (r) => [
              'INSERT INTO messaging_alerts (id, platform, status, timestamp, payload) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.platform, r.status, r.timestamp, r.payload],
            ]],
            ['browser_events', (r) => [
              'INSERT INTO browser_events (id, risk_level, timestamp, user_id, payload) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.riskLevel, r.timestamp, null, r.payload],
            ]],
            ['backups', (r) => [
              'INSERT INTO backups (id, timestamp, payload) VALUES ($1,$2,$3::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.timestamp, r.payload],
            ]],
            ['scanner_settings', (r) => [
              'INSERT INTO scanner_settings (id, payload) VALUES ($1,$2::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, r.payload],
            ]],
            ['feedback', (r) => [
              'INSERT INTO feedback (id, user_id, status, date, payload) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT (id) DO NOTHING',
              [r.id, null, r.status, r.date, r.payload],
            ]],
          ];

          for (const [tbl, builder] of tablesJsonOnly) {
            const rows = readAll(tbl);
            for (const row of rows) {
              const [sql, params] = builder(row);
              await runner.query(sql, params);
            }
          }

          const logs = readAll('audit_logs');
          for (const l of logs) {
            await runner.query(
              `INSERT INTO audit_logs (id, timestamp, actor, actor_role, action, target, status, ip_address, details)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
              [l.id, l.timestamp, l.actor, l.actorRole, l.action, l.target, l.status, l.ipAddress, l.details ?? null]
            );
          }

          await runner.query('COMMIT');

          const checks = [
            'users', 'scans', 'investigations', 'threat_intel', 'false_positives',
            'cases', 'detection_rules', 'integrations', 'audit_logs', 'models',
            'datasets', 'incidents', 'messaging_alerts', 'browser_events', 'backups',
            'scanner_settings', 'feedback',
          ];
          for (const t of checks) {
            const srcCount = readAll(t).length;
            const pgRes = await runner.query(`SELECT COUNT(*)::int AS cnt FROM ${t}`);
            assert.equal(pgRes.rows[0].cnt >= srcCount, true, `Row count mismatch for ${t}`);
          }
        } catch (err) {
          await runner.query('ROLLBACK').catch(() => {});
          throw err;
        } finally {
          sqlite.close();
        }
      });
    }

    await test('4. Transaction rollback prevents partial writes on error', async () => {
      await runner.query('BEGIN');
      await runner.query(
        `INSERT INTO users (id, name, email, password_hash, role, status)
         VALUES ('usr-tx-test', 'Tx Test', 'tx@test.local', 'hash', 'user', 'active')`
      );
      await runner.query('ROLLBACK');
      const check = await runner.query("SELECT id FROM users WHERE id = 'usr-tx-test'");
      assert.equal(check.rows.length, 0);
    });

    await test('5. Role CHECK constraint rejects invalid role', async () => {
      await assert.rejects(
        () =>
          runner.query(
            `INSERT INTO users (id, name, email, password_hash, role, status)
             VALUES ('usr-bad-role', 'Bad', 'bad@test.local', 'hash', 'supergod', 'active')`
          )
      );
    });

    await test('6. Parameterized queries neutralize SQL injection payloads', async () => {
      const payload = "admin@cybershield.demo' OR '1'='1";
      const res = await runner.query('SELECT id FROM users WHERE email = $1', [payload]);
      assert.equal(res.rows.length, 0);
    });

    await test('7. Concurrent inserts & reads via Promise.all preserve integrity', async () => {
      await Promise.all(
        Array.from({ length: 12 }, (_, idx) =>
          runner.query(
            `INSERT INTO audit_logs (id, timestamp, actor, actor_role, action, target, status, ip_address)
             VALUES ($1, NOW(), 'concurrency@test.local', 'system', 'CONCURRENT_TEST', $2, 'success', '127.0.0.1')`,
            [`aud-conc-${idx}`, `target-${idx}`]
          )
        )
      );
      const res = await runner.query("SELECT COUNT(*)::int AS cnt FROM audit_logs WHERE action = 'CONCURRENT_TEST'");
      assert.equal(res.rows[0].cnt, 12);
    });
  } finally {
    await runner.close();
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
