#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

const { Pool } = pg;

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return fallback;
}

const sqlitePath = path.resolve(
  process.cwd(),
  getArg('--sqlite', path.join('data', 'cybershield.db'))
);
const schemaPath = path.resolve(
  process.cwd(),
  'src/lib/server/migrations/001_initial_schema.sql'
);
const databaseUrl = process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();

if (!databaseUrl) {
  console.error('ERROR: DATABASE_URL (or POSTGRES_URL) environment variable is required.');
  process.exit(1);
}

if (!fs.existsSync(sqlitePath)) {
  console.error(`ERROR: SQLite file not found at ${sqlitePath}`);
  process.exit(1);
}

if (!fs.existsSync(schemaPath)) {
  console.error(`ERROR: PostgreSQL migration file not found at ${schemaPath}`);
  process.exit(1);
}

function buildSslConfig(rawUrl) {
  const lower = rawUrl.toLowerCase();
  if (lower.includes('sslmode=disable') || process.env.PGSSL === 'false') {
    return { connectionString: rawUrl, ssl: false };
  }
  if (
    (lower.includes('localhost') || lower.includes('127.0.0.1')) &&
    process.env.PGSSL !== 'true' &&
    !lower.includes('sslmode=require')
  ) {
    return { connectionString: rawUrl, ssl: false };
  }
  const ssl = { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED === 'true' };
  try {
    const parsed = new URL(rawUrl);
    const mode = parsed.searchParams.get('sslmode')?.toLowerCase();
    if (mode && mode !== 'verify-full' && process.env.PGSSL_REJECT_UNAUTHORIZED !== 'true') {
      parsed.searchParams.delete('sslmode');
      return { connectionString: parsed.toString(), ssl };
    }
  } catch {
    /* ignore */
  }
  return { connectionString: rawUrl, ssl };
}

async function migrate() {
  console.log(`[CyberShield Migration] Reading SQLite from: ${sqlitePath}`);
  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const { connectionString, ssl } = buildSslConfig(databaseUrl);
  const pool = new Pool({
    connectionString,
    ssl,
    max: 4,
  });

  const client = await pool.connect();
  try {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await client.query('BEGIN');
    await client.query(schemaSql);
    await client.query(
      "INSERT INTO schema_migrations (id) VALUES ('001_initial_schema') ON CONFLICT (id) DO NOTHING"
    );

    const safeReadAll = (table) => {
      const exists = sqlite
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?")
        .get(table);
      if (!exists) return [];
      return sqlite.prepare(`SELECT * FROM ${table}`).all();
    };

    const summary = {};

    // 1. Users
    const users = safeReadAll('users');
    for (const u of users) {
      await client.query(
        `INSERT INTO users (
          id, name, email, password_hash, role, status, scans_count,
          created_at, last_active, two_factor_enabled, department, preferences
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          email = EXCLUDED.email,
          password_hash = EXCLUDED.password_hash,
          role = EXCLUDED.role,
          status = EXCLUDED.status,
          scans_count = EXCLUDED.scans_count,
          last_active = EXCLUDED.last_active,
          two_factor_enabled = EXCLUDED.two_factor_enabled,
          department = EXCLUDED.department`,
        [
          u.id,
          u.name,
          String(u.email).toLowerCase(),
          u.passwordHash,
          u.role,
          u.status,
          Number(u.scansCount ?? 0),
          u.createdAt,
          !u.lastActive || Number.isNaN(Date.parse(String(u.lastActive))) ? null : u.lastActive,
          Boolean(u.twoFactorEnabled),
          u.department ?? null,
          JSON.stringify({ plainEnglishMode: true, autoWarnHighRisk: true, emailAlerts: true }),
        ]
      );
    }
    summary.users = users.length;

    // 2. Scans
    const scans = safeReadAll('scans');
    for (const s of scans) {
      await client.query(
        `INSERT INTO scans (
          id, scan_number, category, target, risk_level, risk_score, timestamp, user_id, payload
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
        ON CONFLICT (id) DO UPDATE SET
          scan_number = EXCLUDED.scan_number,
          category = EXCLUDED.category,
          target = EXCLUDED.target,
          risk_level = EXCLUDED.risk_level,
          risk_score = EXCLUDED.risk_score,
          timestamp = EXCLUDED.timestamp,
          user_id = EXCLUDED.user_id,
          payload = EXCLUDED.payload`,
        [
          s.id,
          s.scanNumber,
          s.category,
          s.target,
          s.riskLevel,
          Number(s.riskScore ?? 0),
          s.timestamp,
          s.userId ?? null,
          s.payload,
        ]
      );
    }
    summary.scans = scans.length;

    // 3. Investigations
    const investigations = safeReadAll('investigations');
    for (const inv of investigations) {
      await client.query(
        `INSERT INTO investigations (
          id, scan_id, risk_level, review_status, priority, last_activity, payload
        ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
        ON CONFLICT (id) DO UPDATE SET
          risk_level = EXCLUDED.risk_level,
          review_status = EXCLUDED.review_status,
          priority = EXCLUDED.priority,
          last_activity = EXCLUDED.last_activity,
          payload = EXCLUDED.payload`,
        [
          inv.id,
          inv.scanId,
          inv.riskLevel,
          inv.reviewStatus,
          inv.priority,
          inv.lastActivity,
          inv.payload,
        ]
      );
    }
    summary.investigations = investigations.length;

    // 4. Threat Intel
    const threatIntel = safeReadAll('threat_intel');
    for (const ti of threatIntel) {
      await client.query(
        `INSERT INTO threat_intel (
          id, indicator, type, risk, status, last_updated, payload
        ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
        ON CONFLICT (id) DO UPDATE SET
          indicator = EXCLUDED.indicator,
          type = EXCLUDED.type,
          risk = EXCLUDED.risk,
          status = EXCLUDED.status,
          last_updated = EXCLUDED.last_updated,
          payload = EXCLUDED.payload`,
        [ti.id, ti.indicator, ti.type, ti.risk, ti.status, ti.lastUpdated, ti.payload]
      );
    }
    summary.threat_intel = threatIntel.length;

    // 5. False Positives
    const falsePositives = safeReadAll('false_positives');
    for (const fp of falsePositives) {
      await client.query(
        `INSERT INTO false_positives (
          id, scan_id, user_id, status, submitted_at, payload
        ) VALUES ($1, $2, $3, $4, $5, $6::jsonb)
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          payload = EXCLUDED.payload`,
        [fp.id, fp.scanId, fp.userId ?? null, fp.status, fp.submittedAt, fp.payload]
      );
    }
    summary.false_positives = falsePositives.length;

    // 6. Cases
    const cases = safeReadAll('cases');
    for (const c of cases) {
      await client.query(
        `INSERT INTO cases (id, priority, status, updated_at, payload)
         VALUES ($1, $2, $3, $4, $5::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           priority = EXCLUDED.priority,
           status = EXCLUDED.status,
           updated_at = EXCLUDED.updated_at,
           payload = EXCLUDED.payload`,
        [c.id, c.priority, c.status, c.updatedAt, c.payload]
      );
    }
    summary.cases = cases.length;

    // 7. Detection Rules
    const rules = safeReadAll('detection_rules');
    for (const r of rules) {
      await client.query(
        `INSERT INTO detection_rules (id, category, severity, status, last_modified, payload)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           severity = EXCLUDED.severity,
           status = EXCLUDED.status,
           last_modified = EXCLUDED.last_modified,
           payload = EXCLUDED.payload`,
        [r.id, r.category, r.severity, r.status, r.lastModified, r.payload]
      );
    }
    summary.detection_rules = rules.length;

    // 8. Integrations
    const integrations = safeReadAll('integrations');
    for (const integ of integrations) {
      await client.query(
        `INSERT INTO integrations (id, status, last_sync, payload)
         VALUES ($1, $2, $3, $4::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           last_sync = EXCLUDED.last_sync,
           payload = EXCLUDED.payload`,
        [integ.id, integ.status, integ.lastSync, integ.payload]
      );
    }
    summary.integrations = integrations.length;

    // 9. Audit Logs
    const auditLogs = safeReadAll('audit_logs');
    for (const log of auditLogs) {
      await client.query(
        `INSERT INTO audit_logs (
          id, timestamp, actor, actor_role, action, target, status, ip_address, details
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (id) DO NOTHING`,
        [
          log.id,
          log.timestamp,
          log.actor,
          log.actorRole,
          log.action,
          log.target,
          log.status,
          log.ipAddress,
          log.details ?? null,
        ]
      );
    }
    summary.audit_logs = auditLogs.length;

    // 10. Models
    const models = safeReadAll('models');
    for (const m of models) {
      await client.query(
        `INSERT INTO models (id, deployment_status, payload)
         VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           deployment_status = EXCLUDED.deployment_status,
           payload = EXCLUDED.payload`,
        [m.id, m.deploymentStatus, m.payload]
      );
    }
    summary.models = models.length;

    // 11. Datasets
    const datasets = safeReadAll('datasets');
    for (const d of datasets) {
      await client.query(
        `INSERT INTO datasets (id, validation_status, payload)
         VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           validation_status = EXCLUDED.validation_status,
           payload = EXCLUDED.payload`,
        [d.id, d.validationStatus, d.payload]
      );
    }
    summary.datasets = datasets.length;

    // 12. Incidents
    const incidents = safeReadAll('incidents');
    for (const inc of incidents) {
      await client.query(
        `INSERT INTO incidents (id, severity, status, created_at, payload)
         VALUES ($1, $2, $3, $4, $5::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           severity = EXCLUDED.severity,
           status = EXCLUDED.status,
           payload = EXCLUDED.payload`,
        [inc.id, inc.severity, inc.status, inc.createdAt, inc.payload]
      );
    }
    summary.incidents = incidents.length;

    // 13. Messaging Alerts
    const messagingAlerts = safeReadAll('messaging_alerts');
    for (const ma of messagingAlerts) {
      await client.query(
        `INSERT INTO messaging_alerts (id, platform, status, timestamp, payload)
         VALUES ($1, $2, $3, $4, $5::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           payload = EXCLUDED.payload`,
        [ma.id, ma.platform, ma.status, ma.timestamp, ma.payload]
      );
    }
    summary.messaging_alerts = messagingAlerts.length;

    // 14. Browser Events
    const browserEvents = safeReadAll('browser_events');
    for (const be of browserEvents) {
      await client.query(
        `INSERT INTO browser_events (id, risk_level, timestamp, user_id, payload)
         VALUES ($1, $2, $3, $4, $5::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           risk_level = EXCLUDED.risk_level,
           payload = EXCLUDED.payload`,
        [be.id, be.riskLevel, be.timestamp, null, be.payload]
      );
    }
    summary.browser_events = browserEvents.length;

    // 15. Backups
    const backups = safeReadAll('backups');
    for (const bk of backups) {
      await client.query(
        `INSERT INTO backups (id, timestamp, payload)
         VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`,
        [bk.id, bk.timestamp, bk.payload]
      );
    }
    summary.backups = backups.length;

    // 16. Scanner Settings
    const scannerSettings = safeReadAll('scanner_settings');
    for (const ss of scannerSettings) {
      await client.query(
        `INSERT INTO scanner_settings (id, payload)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`,
        [ss.id, ss.payload]
      );
    }
    summary.scanner_settings = scannerSettings.length;

    // 17. Feedback
    const feedback = safeReadAll('feedback');
    for (const fb of feedback) {
      await client.query(
        `INSERT INTO feedback (id, user_id, status, date, payload)
         VALUES ($1, $2, $3, $4, $5::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           payload = EXCLUDED.payload`,
        [fb.id, null, fb.status, fb.date, fb.payload]
      );
    }
    summary.feedback = feedback.length;

    await client.query('COMMIT');
    console.log('[CyberShield Migration] SQLite -> PostgreSQL migration succeeded:');
    console.table(summary);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[CyberShield Migration] Failed, rolled back transaction:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
    sqlite.close();
  }
}

migrate();
