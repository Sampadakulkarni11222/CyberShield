import crypto from 'node:crypto';
import {
  ScanRecord,
  InvestigationRecord,
  ThreatIntelIndicator,
  FalsePositiveReport,
  AnalystCase,
  AdminUser,
  UserPreferences,
  DetectionRule,
  SystemIntegration,
  AuditLogEntry,
  ModelInfo,
  DatasetInfo,
  IncidentInfo,
  MessagingAlert,
  BrowserProtectionEvent,
  BackupSnapshot,
  ScannerSettings,
  FeedbackItem,
} from '@/types';
import {
  INITIAL_SCANS,
  INITIAL_INVESTIGATIONS,
  INITIAL_THREAT_INTEL,
  INITIAL_FALSE_POSITIVES,
  INITIAL_CASES,
  INITIAL_USERS,
  INITIAL_DETECTION_RULES,
  INITIAL_INTEGRATIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_MODELS,
  INITIAL_DATASETS,
  INITIAL_INCIDENTS,
  INITIAL_MESSAGING_ALERTS,
  INITIAL_BROWSER_EVENTS,
} from '@/mock-data/initialData';
import { hashPasswordSync } from '@/lib/server/password';
import { DbClientLike, getPool, withTransaction } from '@/lib/server/pgPool';
import { MIGRATIONS } from '@/lib/server/migrations';
import { logger } from '@/lib/server/logger';

export interface StoredUser extends AdminUser {
  passwordHash: string;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  plainEnglishMode: true,
  autoWarnHighRisk: true,
  emailAlerts: true,
};

export const DEFAULT_SCANNER_SETTINGS: ScannerSettings = {
  maxFileSizeMb: '50',
  supportedExtensions: '.pdf, .docx, .xlsx, .exe, .zip, .dll, .ps1, .jar, .scr, .msi',
  scanTimeoutSec: '15',
  guestScanLimitPerHour: '10',
  urlRateLimitPerMin: '60',
  highRiskThreshold: '68',
  mediumRiskThreshold: '32',
  historyRetentionDays: '90',
};

const INITIAL_BACKUPS: BackupSnapshot[] = [
  {
    id: 'SNP-20261028-01',
    timestamp: '2026-10-28T04:00:00Z',
    size: '4.8 GB',
    type: 'Full System & Cold Vault',
    status: 'verified',
    checksum: 'sha256:88fa29c...102a',
  },
  {
    id: 'SNP-20261027-01',
    timestamp: '2026-10-27T04:00:00Z',
    size: '1.2 GB',
    type: 'Incremental Telemetry',
    status: 'success',
    checksum: 'sha256:71bc44e...991c',
  },
  {
    id: 'SNP-20261026-01',
    timestamp: '2026-10-26T04:00:00Z',
    size: '1.1 GB',
    type: 'Incremental Telemetry',
    status: 'success',
    checksum: 'sha256:32ad10f...445e',
  },
];

const INITIAL_FEEDBACK: FeedbackItem[] = [
  {
    id: 'fb-001',
    user: 'alex.rivera@cybershield.demo',
    date: '2026-10-28',
    category: 'url',
    message:
      'The URL scanner caught a PayPal phishing link that bypassed our browser filter! Very clear breakdown of the Telegram exfiltration.',
    rating: 5,
    status: 'reviewed',
  },
  {
    id: 'fb-002',
    user: 'sophia.patel@acme-enterprises.org',
    date: '2026-10-27',
    category: 'email',
    message:
      'The BEC explanation was helpful for our finance desk. Adding executive voice verification instructions was a great recommendation.',
    rating: 5,
    status: 'reviewed',
  },
  {
    id: 'fb-003',
    user: 'j.sterling@external-contractor.com',
    date: '2026-10-25',
    category: 'file',
    message:
      'My deployment script was flagged for obfuscated PowerShell. I filed a false positive with our developer cert details.',
    rating: 3,
    status: 'action_taken',
  },
  {
    id: 'fb-004',
    user: 'marcus.v@acmecorp.internal',
    date: '2026-10-24',
    category: 'image',
    message:
      'The parking meter QR code scan gave me confidence not to pay through the fake sticker. Saved me from credit card theft.',
    rating: 5,
    status: 'pending',
  },
];

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function toTsOrNull(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  const str = String(value).trim();
  if (!str || Number.isNaN(Date.parse(str))) return null;
  return new Date(str).toISOString();
}

function parseJson<T>(value: unknown): T {
  if (typeof value === 'string') {
    return JSON.parse(value) as T;
  }
  return value as T;
}

async function runMigrations(client: DbClientLike) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const appliedRes = await client.query<{ id: string }>('SELECT id FROM schema_migrations');
  const applied = new Set(appliedRes.rows.map((r) => r.id));

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.id)) continue;
    await client.query(migration.sql);
    await client.query(
      'INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING',
      [migration.id]
    );
    logger.info('db_migration_applied', { migrationId: migration.id });
  }
}

async function seedDatabaseWithClient(client: DbClientLike, forceReset = false) {
  if (forceReset) {
    const tables = [
      'password_reset_tokens',
      'rate_limits',
      'investigations',
      'false_positives',
      'browser_events',
      'feedback',
      'scans',
      'users',
      'threat_intel',
      'cases',
      'detection_rules',
      'integrations',
      'audit_logs',
      'models',
      'datasets',
      'incidents',
      'messaging_alerts',
      'backups',
      'scanner_settings',
    ];
    for (const t of tables) {
      await client.query(`DELETE FROM ${t}`);
    }
  }

  const hasRows = async (table: string): Promise<boolean> => {
    const res = await client.query<{ cnt: string }>(`SELECT COUNT(*)::text AS cnt FROM ${table}`);
    return Number(res.rows[0]?.cnt ?? 0) > 0;
  };

  if (!(await hasRows('backups'))) {
    for (const bk of INITIAL_BACKUPS) {
      await client.query(
        'INSERT INTO backups (id, timestamp, payload) VALUES ($1, $2, $3::jsonb) ON CONFLICT (id) DO NOTHING',
        [bk.id, bk.timestamp, JSON.stringify(bk)]
      );
    }
  }

  if (!(await hasRows('scanner_settings'))) {
    await client.query(
      "INSERT INTO scanner_settings (id, payload) VALUES ('default', $1::jsonb) ON CONFLICT (id) DO NOTHING",
      [JSON.stringify(DEFAULT_SCANNER_SETTINGS)]
    );
  }

  if (!forceReset && (process.env.SKIP_DEMO_SEED === 'true' || (await hasRows('users')))) {
    if (!(await hasRows('feedback'))) {
      for (const fb of INITIAL_FEEDBACK) {
        await client.query(
          'INSERT INTO feedback (id, user_id, status, date, payload) VALUES ($1, $2, $3, $4, $5::jsonb) ON CONFLICT (id) DO NOTHING',
          [fb.id, null, fb.status, fb.date, JSON.stringify(fb)]
        );
      }
    }
    return;
  }

  const demoPassHash = hashPasswordSync('Demo@1234');

  for (const u of INITIAL_USERS) {
    await client.query(
      `INSERT INTO users (
        id, name, email, password_hash, role, status, scans_count,
        created_at, last_active, two_factor_enabled, department, preferences
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)
      ON CONFLICT (id) DO NOTHING`,
      [
        u.id,
        u.name,
        u.email.toLowerCase(),
        demoPassHash,
        u.role,
        u.status,
        u.scansCount,
        u.createdAt,
        toTsOrNull(u.lastActive),
        Boolean(u.twoFactorEnabled),
        u.department ?? null,
        JSON.stringify(u.preferences ?? DEFAULT_USER_PREFERENCES),
      ]
    );
  }

  if (!(await hasRows('feedback'))) {
    for (const fb of INITIAL_FEEDBACK) {
      const ownerId = fb.user === 'alex.rivera@cybershield.demo' ? 'usr-001' : null;
      await client.query(
        'INSERT INTO feedback (id, user_id, status, date, payload) VALUES ($1, $2, $3, $4, $5::jsonb) ON CONFLICT (id) DO NOTHING',
        [fb.id, ownerId, fb.status, fb.date, JSON.stringify(fb)]
      );
    }
  }

  for (const s of INITIAL_SCANS) {
    const scanWithOwner: ScanRecord = { ...s, userId: s.userId ?? 'usr-001' };
    await client.query(
      `INSERT INTO scans (
        id, scan_number, category, target, risk_level, risk_score, timestamp, user_id, payload
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
      ON CONFLICT (id) DO NOTHING`,
      [
        scanWithOwner.id,
        scanWithOwner.scanNumber,
        scanWithOwner.category,
        scanWithOwner.target,
        scanWithOwner.riskLevel,
        scanWithOwner.riskScore,
        scanWithOwner.timestamp,
        'usr-001',
        JSON.stringify(scanWithOwner),
      ]
    );
  }

  for (const inv of INITIAL_INVESTIGATIONS) {
    await client.query(
      `INSERT INTO investigations (
        id, scan_id, risk_level, review_status, priority, last_activity, payload
      ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
      ON CONFLICT (id) DO NOTHING`,
      [
        inv.id,
        inv.scanId,
        inv.riskLevel,
        inv.reviewStatus,
        inv.priority,
        inv.lastActivity,
        JSON.stringify(inv),
      ]
    );
  }

  for (const ti of INITIAL_THREAT_INTEL) {
    await client.query(
      `INSERT INTO threat_intel (
        id, indicator, type, risk, status, last_updated, payload
      ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
      ON CONFLICT (id) DO NOTHING`,
      [ti.id, ti.indicator, ti.type, ti.risk, ti.status, ti.lastUpdated, JSON.stringify(ti)]
    );
  }

  for (const fp of INITIAL_FALSE_POSITIVES) {
    await client.query(
      `INSERT INTO false_positives (
        id, scan_id, user_id, status, submitted_at, payload
      ) VALUES ($1, $2, $3, $4, $5, $6::jsonb)
      ON CONFLICT (id) DO NOTHING`,
      [fp.id, fp.scanId, fp.userId ?? null, fp.status, fp.submittedAt, JSON.stringify(fp)]
    );
  }

  for (const c of INITIAL_CASES) {
    await client.query(
      `INSERT INTO cases (id, priority, status, updated_at, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [c.id, c.priority, c.status, c.updatedAt, JSON.stringify(c)]
    );
  }

  for (const r of INITIAL_DETECTION_RULES) {
    await client.query(
      `INSERT INTO detection_rules (id, category, severity, status, last_modified, payload)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [r.id, r.category, r.severity, r.status, r.lastModified, JSON.stringify(r)]
    );
  }

  for (const integ of INITIAL_INTEGRATIONS) {
    await client.query(
      `INSERT INTO integrations (id, status, last_sync, payload)
       VALUES ($1, $2, $3, $4::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [integ.id, integ.status, integ.lastSync, JSON.stringify(integ)]
    );
  }

  for (const log of INITIAL_AUDIT_LOGS) {
    await client.query(
      `INSERT INTO audit_logs (id, timestamp, actor, actor_role, action, target, status, ip_address, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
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

  for (const m of INITIAL_MODELS) {
    await client.query(
      `INSERT INTO models (id, deployment_status, payload)
       VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [m.id, m.deploymentStatus, JSON.stringify(m)]
    );
  }

  for (const ds of INITIAL_DATASETS) {
    await client.query(
      `INSERT INTO datasets (id, validation_status, payload)
       VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [ds.id, ds.validationStatus, JSON.stringify(ds)]
    );
  }

  for (const inc of INITIAL_INCIDENTS) {
    await client.query(
      `INSERT INTO incidents (id, severity, status, created_at, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [inc.id, inc.severity, inc.status, inc.createdAt, JSON.stringify(inc)]
    );
  }

  for (const ma of INITIAL_MESSAGING_ALERTS) {
    await client.query(
      `INSERT INTO messaging_alerts (id, platform, status, timestamp, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [ma.id, ma.platform, ma.status, ma.timestamp, JSON.stringify(ma)]
    );
  }

  for (const be of INITIAL_BROWSER_EVENTS) {
    await client.query(
      `INSERT INTO browser_events (id, risk_level, timestamp, user_id, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [be.id, be.riskLevel, be.timestamp, null, JSON.stringify(be)]
    );
  }
}

export async function ensureDbReady(): Promise<void> {
  if (!globalThis.__cybershieldDbReadyPromise) {
    globalThis.__cybershieldDbReadyPromise = withTransaction(async (client) => {
      await runMigrations(client);
      await seedDatabaseWithClient(client, false);
    }).catch((err) => {
      globalThis.__cybershieldDbReadyPromise = undefined;
      throw err;
    });
  }
  await globalThis.__cybershieldDbReadyPromise;
}

export async function dbResetSeedData(): Promise<void> {
  await ensureDbReady();
  await withTransaction(async (client) => {
    await seedDatabaseWithClient(client, true);
  });
}

/* ── EMAIL ALIAS MAP FOR DEMO LOGINS ─────────────────────── */
const EMAIL_ALIASES: Record<string, string> = {
  'user@cybershield.demo': 'alex.rivera@cybershield.demo',
  'analyst@cybershield.demo': 'sarah.jenkins@cybershield.demo',
};

function rowToStoredUser(row: Record<string, unknown>): StoredUser {
  const prefs = row.preferences
    ? { ...DEFAULT_USER_PREFERENCES, ...parseJson<Partial<UserPreferences>>(row.preferences) }
    : DEFAULT_USER_PREFERENCES;

  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: row.role as AdminUser['role'],
    status: row.status as AdminUser['status'],
    scansCount: Number(row.scans_count),
    createdAt: toIso(row.created_at),
    lastActive: row.last_active ? toIso(row.last_active) : 'Never',
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    department: row.department ? String(row.department) : undefined,
    preferences: prefs,
  };
}

export async function dbFindUserByEmail(email: string): Promise<StoredUser | null> {
  await ensureDbReady();
  const pool = getPool();
  const normalized = email.trim().toLowerCase();
  const resolved = EMAIL_ALIASES[normalized] || normalized;
  const res = await pool.query<Record<string, unknown>>(
    'SELECT * FROM users WHERE email = $1 OR email = $2 LIMIT 1',
    [normalized, resolved]
  );
  return res.rows[0] ? rowToStoredUser(res.rows[0]) : null;
}

export async function dbFindUserById(id: string): Promise<StoredUser | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<Record<string, unknown>>('SELECT * FROM users WHERE id = $1 LIMIT 1', [
    id,
  ]);
  return res.rows[0] ? rowToStoredUser(res.rows[0]) : null;
}

export async function dbFindDemoUserByRole(
  role: 'user' | 'analyst' | 'admin'
): Promise<StoredUser | null> {
  await ensureDbReady();
  const pool = getPool();
  const targetEmail =
    role === 'admin'
      ? 'admin@cybershield.demo'
      : role === 'analyst'
      ? 'sarah.jenkins@cybershield.demo'
      : 'alex.rivera@cybershield.demo';
  const res = await pool.query<Record<string, unknown>>(
    'SELECT * FROM users WHERE email = $1 LIMIT 1',
    [targetEmail]
  );
  if (res.rows[0]) return rowToStoredUser(res.rows[0]);
  const fallback = await pool.query<Record<string, unknown>>(
    'SELECT * FROM users WHERE role = $1 LIMIT 1',
    [role]
  );
  return fallback.rows[0] ? rowToStoredUser(fallback.rows[0]) : null;
}

export async function dbCreateUser(params: {
  name: string;
  email: string;
  passwordHash: string;
  department?: string;
}): Promise<StoredUser> {
  await ensureDbReady();
  const pool = getPool();
  const now = new Date().toISOString();
  const id = `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const normalizedEmail = params.email.trim().toLowerCase();

  await pool.query(
    `INSERT INTO users (
      id, name, email, password_hash, role, status, scans_count,
      created_at, last_active, two_factor_enabled, department, preferences
    ) VALUES ($1, $2, $3, $4, 'user', 'active', 0, $5, $6, FALSE, $7, $8::jsonb)`,
    [
      id,
      params.name.trim(),
      normalizedEmail,
      params.passwordHash,
      now,
      now,
      params.department ?? 'General User',
      JSON.stringify(DEFAULT_USER_PREFERENCES),
    ]
  );
  const created = await dbFindUserById(id);
  if (!created) {
    throw new Error('Failed to retrieve newly created user.');
  }
  return created;
}

export async function dbUpdateUser(
  id: string,
  updates: Partial<AdminUser> & { passwordHash?: string }
): Promise<StoredUser | null> {
  await ensureDbReady();
  const pool = getPool();
  const existing = await dbFindUserById(id);
  if (!existing) return null;

  const mergedPreferences: UserPreferences = {
    ...DEFAULT_USER_PREFERENCES,
    ...(existing.preferences ?? {}),
    ...(updates.preferences ?? {}),
  };

  const merged = {
    name: updates.name ?? existing.name,
    email: updates.email ? updates.email.toLowerCase() : existing.email,
    passwordHash: updates.passwordHash ?? existing.passwordHash,
    role: updates.role ?? existing.role,
    status: updates.status ?? existing.status,
    scansCount: updates.scansCount ?? existing.scansCount,
    lastActive: updates.lastActive ?? existing.lastActive,
    twoFactorEnabled:
      updates.twoFactorEnabled !== undefined
        ? updates.twoFactorEnabled
        : existing.twoFactorEnabled,
    department: updates.department !== undefined ? updates.department : existing.department,
    preferences: mergedPreferences,
  };

  await pool.query(
    `UPDATE users
     SET name = $1,
         email = $2,
         password_hash = $3,
         role = $4,
         status = $5,
         scans_count = $6,
         last_active = $7,
         two_factor_enabled = $8,
         department = $9,
         preferences = $10::jsonb
     WHERE id = $11`,
    [
      merged.name,
      merged.email,
      merged.passwordHash,
      merged.role,
      merged.status,
      merged.scansCount,
      toTsOrNull(merged.lastActive),
      Boolean(merged.twoFactorEnabled),
      merged.department ?? null,
      JSON.stringify(merged.preferences),
      id,
    ]
  );

  return dbFindUserById(id);
}

export async function dbListUsers(): Promise<AdminUser[]> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<Record<string, unknown>>(
    'SELECT * FROM users ORDER BY created_at DESC'
  );
  return res.rows.map((r) => {
    const { passwordHash: _pw, ...user } = rowToStoredUser(r);
    return user;
  });
}

/* ── GENERIC JSON PAYLOAD TABLE READERS ──────────────────── */
async function parsePayloads<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(sql, params);
  return res.rows.map((r) => parseJson<T>(r.payload));
}

export async function dbListScans(userId?: string): Promise<ScanRecord[]> {
  if (userId) {
    return parsePayloads<ScanRecord>(
      'SELECT payload FROM scans WHERE user_id = $1 ORDER BY timestamp DESC',
      [userId]
    );
  }
  return parsePayloads<ScanRecord>('SELECT payload FROM scans ORDER BY timestamp DESC');
}

export async function dbGetScanById(id: string): Promise<ScanRecord | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM scans WHERE id = $1 LIMIT 1',
    [id]
  );
  return res.rows[0] ? parseJson<ScanRecord>(res.rows[0].payload) : null;
}

export async function dbGetScanWithOwner(
  id: string
): Promise<{ scan: ScanRecord; userId: string | null } | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown; user_id: string | null }>(
    'SELECT payload, user_id FROM scans WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  return {
    scan: parseJson<ScanRecord>(res.rows[0].payload),
    userId: res.rows[0].user_id,
  };
}

export async function dbPruneExpiredScans(
  retentionDays?: number,
  client?: DbClientLike
): Promise<number> {
  const runner = client ?? getPool();
  let days = retentionDays;
  if (days === undefined) {
    const settings = await dbGetScannerSettings();
    days = Number(settings.historyRetentionDays);
  }
  if (!Number.isFinite(days) || days <= 0) return 0;

  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
  const res = await runner.query('DELETE FROM scans WHERE timestamp < $1', [cutoff]);
  return res.rowCount ?? 0;
}

export async function dbAddScan(scan: ScanRecord, userId?: string): Promise<ScanRecord> {
  await ensureDbReady();
  const scanToSave: ScanRecord = {
    ...scan,
    ...(userId ? { userId } : {}),
  };

  await withTransaction(async (client) => {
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
        scanToSave.id,
        scanToSave.scanNumber,
        scanToSave.category,
        scanToSave.target,
        scanToSave.riskLevel,
        scanToSave.riskScore,
        scanToSave.timestamp,
        userId ?? null,
        JSON.stringify(scanToSave),
      ]
    );

    if (userId) {
      await client.query(
        'UPDATE users SET scans_count = scans_count + 1, last_active = $1 WHERE id = $2',
        [new Date().toISOString(), userId]
      );
    }

    if (scanToSave.riskLevel === 'high' || scanToSave.riskLevel === 'medium') {
      const existingInv = await client.query<{ id: string }>(
        'SELECT id FROM investigations WHERE scan_id = $1 LIMIT 1',
        [scanToSave.id]
      );
      if (existingInv.rows.length === 0) {
        const inv: InvestigationRecord = {
          id: `inv-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          scanId: scanToSave.id,
          scanRecord: scanToSave,
          target: scanToSave.targetDisplay || scanToSave.target,
          scanType: scanToSave.category,
          riskLevel: scanToSave.riskLevel,
          reviewStatus: 'needs_review',
          priority: scanToSave.riskLevel === 'high' ? 'high' : 'medium',
          assignedAnalyst: 'Unassigned',
          firstSeen: scanToSave.timestamp,
          lastActivity: scanToSave.timestamp,
          notes: [],
          tags: [
            scanToSave.category,
            scanToSave.riskLevel === 'high' ? 'auto-escalated' : 'heuristic-flag',
          ],
        };
        await client.query(
          `INSERT INTO investigations (
            id, scan_id, risk_level, review_status, priority, last_activity, payload
          ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
          ON CONFLICT (id) DO NOTHING`,
          [
            inv.id,
            inv.scanId,
            inv.riskLevel,
            inv.reviewStatus,
            inv.priority,
            inv.lastActivity,
            JSON.stringify(inv),
          ]
        );
      }
    }

    const settingsRes = await client.query<{ payload: unknown }>(
      "SELECT payload FROM scanner_settings WHERE id = 'default' LIMIT 1"
    );
    if (settingsRes.rows[0]) {
      const parsed = parseJson<Partial<ScannerSettings>>(settingsRes.rows[0].payload);
      const retention = Number(parsed.historyRetentionDays ?? DEFAULT_SCANNER_SETTINGS.historyRetentionDays);
      await dbPruneExpiredScans(retention, client);
    }
  });

  return scanToSave;
}

export async function dbDeleteScan(id: string): Promise<boolean> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query('DELETE FROM scans WHERE id = $1', [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function dbListInvestigations(): Promise<InvestigationRecord[]> {
  return parsePayloads<InvestigationRecord>(
    'SELECT payload FROM investigations ORDER BY last_activity DESC'
  );
}

export async function dbAddInvestigation(
  inv: InvestigationRecord
): Promise<InvestigationRecord> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
    `INSERT INTO investigations (
      id, scan_id, risk_level, review_status, priority, last_activity, payload
    ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
    ON CONFLICT (id) DO UPDATE SET
      scan_id = EXCLUDED.scan_id,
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
      JSON.stringify(inv),
    ]
  );
  return inv;
}

export async function dbUpdateInvestigation(
  id: string,
  updates: Partial<InvestigationRecord>
): Promise<InvestigationRecord | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM investigations WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const existing = parseJson<InvestigationRecord>(res.rows[0].payload);
  const merged: InvestigationRecord = { ...existing, ...updates, id };
  await pool.query(
    `UPDATE investigations
     SET risk_level = $1, review_status = $2, priority = $3, last_activity = $4, payload = $5::jsonb
     WHERE id = $6`,
    [
      merged.riskLevel,
      merged.reviewStatus,
      merged.priority,
      merged.lastActivity,
      JSON.stringify(merged),
      id,
    ]
  );
  return merged;
}

export async function dbListThreatIntel(): Promise<ThreatIntelIndicator[]> {
  return parsePayloads<ThreatIntelIndicator>(
    'SELECT payload FROM threat_intel ORDER BY last_updated DESC'
  );
}

export async function dbAddThreatIntel(
  item: ThreatIntelIndicator
): Promise<ThreatIntelIndicator> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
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
    [item.id, item.indicator, item.type, item.risk, item.status, item.lastUpdated, JSON.stringify(item)]
  );
  return item;
}

export async function dbUpdateThreatIntel(
  id: string,
  updates: Partial<ThreatIntelIndicator>
): Promise<ThreatIntelIndicator | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM threat_intel WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const merged = { ...parseJson<ThreatIntelIndicator>(res.rows[0].payload), ...updates, id };
  await pool.query(
    `UPDATE threat_intel
     SET indicator = $1, type = $2, risk = $3, status = $4, last_updated = $5, payload = $6::jsonb
     WHERE id = $7`,
    [
      merged.indicator,
      merged.type,
      merged.risk,
      merged.status,
      merged.lastUpdated,
      JSON.stringify(merged),
      id,
    ]
  );
  return merged;
}

export async function dbListFalsePositives(userId?: string): Promise<FalsePositiveReport[]> {
  if (userId) {
    return parsePayloads<FalsePositiveReport>(
      'SELECT payload FROM false_positives WHERE user_id = $1 ORDER BY submitted_at DESC',
      [userId]
    );
  }
  return parsePayloads<FalsePositiveReport>(
    'SELECT payload FROM false_positives ORDER BY submitted_at DESC'
  );
}

export async function dbAddFalsePositive(
  fp: FalsePositiveReport,
  userId?: string
): Promise<FalsePositiveReport> {
  await ensureDbReady();
  const record: FalsePositiveReport = {
    ...fp,
    ...(userId ? { userId } : {}),
  };

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO false_positives (id, scan_id, user_id, status, submitted_at, payload)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         scan_id = EXCLUDED.scan_id,
         user_id = EXCLUDED.user_id,
         status = EXCLUDED.status,
         submitted_at = EXCLUDED.submitted_at,
         payload = EXCLUDED.payload`,
      [record.id, record.scanId, userId ?? record.userId ?? null, record.status, record.submittedAt, JSON.stringify(record)]
    );

    const scanRes = await client.query<{ payload: unknown }>(
      'SELECT payload FROM scans WHERE id = $1 LIMIT 1',
      [record.scanId]
    );
    if (scanRes.rows[0]) {
      const scan = parseJson<ScanRecord>(scanRes.rows[0].payload);
      scan.reportedAsFalsePositive = true;
      await client.query('UPDATE scans SET payload = $1::jsonb WHERE id = $2', [
        JSON.stringify(scan),
        scan.id,
      ]);
    }
  });

  return record;
}

export async function dbUpdateFalsePositive(
  id: string,
  updates: Partial<FalsePositiveReport>
): Promise<FalsePositiveReport | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM false_positives WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const merged = { ...parseJson<FalsePositiveReport>(res.rows[0].payload), ...updates, id };
  await pool.query(
    'UPDATE false_positives SET status = $1, payload = $2::jsonb WHERE id = $3',
    [merged.status, JSON.stringify(merged), id]
  );
  return merged;
}

export async function dbListCases(): Promise<AnalystCase[]> {
  return parsePayloads<AnalystCase>('SELECT payload FROM cases ORDER BY updated_at DESC');
}

export async function dbAddCase(c: AnalystCase): Promise<AnalystCase> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
    `INSERT INTO cases (id, priority, status, updated_at, payload)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       priority = EXCLUDED.priority,
       status = EXCLUDED.status,
       updated_at = EXCLUDED.updated_at,
       payload = EXCLUDED.payload`,
    [c.id, c.priority, c.status, c.updatedAt, JSON.stringify(c)]
  );
  return c;
}

export async function dbUpdateCase(
  id: string,
  updates: Partial<AnalystCase>
): Promise<AnalystCase | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM cases WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const merged = { ...parseJson<AnalystCase>(res.rows[0].payload), ...updates, id };
  await pool.query(
    'UPDATE cases SET priority = $1, status = $2, updated_at = $3, payload = $4::jsonb WHERE id = $5',
    [merged.priority, merged.status, merged.updatedAt, JSON.stringify(merged), id]
  );
  return merged;
}

export async function dbListDetectionRules(): Promise<DetectionRule[]> {
  return parsePayloads<DetectionRule>('SELECT payload FROM detection_rules ORDER BY id ASC');
}

export async function dbAddDetectionRule(rule: DetectionRule): Promise<DetectionRule> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
    `INSERT INTO detection_rules (id, category, severity, status, last_modified, payload)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       category = EXCLUDED.category,
       severity = EXCLUDED.severity,
       status = EXCLUDED.status,
       last_modified = EXCLUDED.last_modified,
       payload = EXCLUDED.payload`,
    [rule.id, rule.category, rule.severity, rule.status, rule.lastModified, JSON.stringify(rule)]
  );
  return rule;
}

export async function dbUpdateDetectionRule(
  id: string,
  updates: Partial<DetectionRule>
): Promise<DetectionRule | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM detection_rules WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const merged = { ...parseJson<DetectionRule>(res.rows[0].payload), ...updates, id };
  await pool.query(
    `UPDATE detection_rules
     SET category = $1, severity = $2, status = $3, last_modified = $4, payload = $5::jsonb
     WHERE id = $6`,
    [
      merged.category,
      merged.severity,
      merged.status,
      merged.lastModified,
      JSON.stringify(merged),
      id,
    ]
  );
  return merged;
}

export async function dbListIntegrations(): Promise<SystemIntegration[]> {
  return parsePayloads<SystemIntegration>('SELECT payload FROM integrations ORDER BY id ASC');
}

export async function dbUpdateIntegration(
  id: string,
  updates: Partial<SystemIntegration>
): Promise<SystemIntegration | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM integrations WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const merged = { ...parseJson<SystemIntegration>(res.rows[0].payload), ...updates, id };
  await pool.query(
    'UPDATE integrations SET status = $1, last_sync = $2, payload = $3::jsonb WHERE id = $4',
    [merged.status, merged.lastSync, JSON.stringify(merged), id]
  );
  return merged;
}

export async function dbListAuditLogs(): Promise<AuditLogEntry[]> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<Record<string, unknown>>(
    'SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 500'
  );
  return res.rows.map((r) => ({
    id: String(r.id),
    timestamp: toIso(r.timestamp),
    actor: String(r.actor),
    actorRole: r.actor_role as AuditLogEntry['actorRole'],
    action: String(r.action),
    target: String(r.target),
    status: r.status as AuditLogEntry['status'],
    ipAddress: String(r.ip_address),
    details: r.details ? String(r.details) : undefined,
  }));
}

export async function dbAddAuditLog(
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
): Promise<AuditLogEntry> {
  await ensureDbReady();
  const pool = getPool();
  const full: AuditLogEntry = {
    id: entry.id || `aud-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    timestamp: entry.timestamp || new Date().toISOString(),
    actor: entry.actor,
    actorRole: entry.actorRole,
    action: entry.action,
    target: entry.target,
    status: entry.status,
    ipAddress: entry.ipAddress || '127.0.0.1',
    details: entry.details,
  };
  await pool.query(
    `INSERT INTO audit_logs (id, timestamp, actor, actor_role, action, target, status, ip_address, details)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (id) DO NOTHING`,
    [
      full.id,
      full.timestamp,
      full.actor,
      full.actorRole,
      full.action,
      full.target,
      full.status,
      full.ipAddress,
      full.details ?? null,
    ]
  );
  return full;
}

export async function dbListModels(): Promise<ModelInfo[]> {
  return parsePayloads<ModelInfo>('SELECT payload FROM models ORDER BY id ASC');
}

export async function dbListDatasets(): Promise<DatasetInfo[]> {
  return parsePayloads<DatasetInfo>('SELECT payload FROM datasets ORDER BY id ASC');
}

export async function dbAddDataset(ds: DatasetInfo): Promise<DatasetInfo> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
    `INSERT INTO datasets (id, validation_status, payload)
     VALUES ($1, $2, $3::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       validation_status = EXCLUDED.validation_status,
       payload = EXCLUDED.payload`,
    [ds.id, ds.validationStatus, JSON.stringify(ds)]
  );
  return ds;
}

export async function dbDeleteDataset(id: string): Promise<boolean> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query('DELETE FROM datasets WHERE id = $1', [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function dbListIncidents(): Promise<IncidentInfo[]> {
  return parsePayloads<IncidentInfo>('SELECT payload FROM incidents ORDER BY created_at DESC');
}

export async function dbUpdateIncident(
  id: string,
  updates: Partial<IncidentInfo>
): Promise<IncidentInfo | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM incidents WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const merged = { ...parseJson<IncidentInfo>(res.rows[0].payload), ...updates, id };
  await pool.query(
    'UPDATE incidents SET severity = $1, status = $2, payload = $3::jsonb WHERE id = $4',
    [merged.severity, merged.status, JSON.stringify(merged), id]
  );
  return merged;
}

export async function dbListMessagingAlerts(): Promise<MessagingAlert[]> {
  return parsePayloads<MessagingAlert>(
    'SELECT payload FROM messaging_alerts ORDER BY timestamp DESC'
  );
}

export async function dbUpdateMessagingAlert(
  id: string,
  updates: Partial<MessagingAlert>
): Promise<MessagingAlert | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM messaging_alerts WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const merged = { ...parseJson<MessagingAlert>(res.rows[0].payload), ...updates, id };
  await pool.query(
    'UPDATE messaging_alerts SET status = $1, payload = $2::jsonb WHERE id = $3',
    [merged.status, JSON.stringify(merged), id]
  );
  return merged;
}

export async function dbListBrowserEvents(userId?: string): Promise<BrowserProtectionEvent[]> {
  if (userId) {
    return parsePayloads<BrowserProtectionEvent>(
      'SELECT payload FROM browser_events WHERE user_id = $1 ORDER BY timestamp DESC',
      [userId]
    );
  }
  return parsePayloads<BrowserProtectionEvent>(
    'SELECT payload FROM browser_events ORDER BY timestamp DESC'
  );
}

export async function dbAddBrowserEvent(
  ev: BrowserProtectionEvent,
  userId?: string
): Promise<BrowserProtectionEvent> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
    `INSERT INTO browser_events (id, risk_level, timestamp, user_id, payload)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       risk_level = EXCLUDED.risk_level,
       timestamp = EXCLUDED.timestamp,
       user_id = EXCLUDED.user_id,
       payload = EXCLUDED.payload`,
    [ev.id, ev.riskLevel, ev.timestamp, userId ?? null, JSON.stringify(ev)]
  );
  return ev;
}

export async function dbListBackups(): Promise<BackupSnapshot[]> {
  return parsePayloads<BackupSnapshot>('SELECT payload FROM backups ORDER BY timestamp DESC');
}

export async function dbCreateBackupSnapshot(): Promise<BackupSnapshot> {
  await ensureDbReady();
  return withTransaction(async (client) => {
    const now = new Date().toISOString();
    const id = `SNP-${now.slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-4)}`;

    const [
      scans,
      investigations,
      threatIntel,
      falsePositives,
      cases,
      detectionRules,
      incidents,
      feedback,
      scannerSettings,
    ] = await Promise.all([
      client.query('SELECT payload FROM scans'),
      client.query('SELECT payload FROM investigations'),
      client.query('SELECT payload FROM threat_intel'),
      client.query('SELECT payload FROM false_positives'),
      client.query('SELECT payload FROM cases'),
      client.query('SELECT payload FROM detection_rules'),
      client.query('SELECT payload FROM incidents'),
      client.query('SELECT payload FROM feedback'),
      client.query("SELECT payload FROM scanner_settings WHERE id = 'default'"),
    ]);

    const snapshotDocument = {
      exportedAt: now,
      engine: 'postgresql',
      counts: {
        scans: scans.rows.length,
        investigations: investigations.rows.length,
        threatIntel: threatIntel.rows.length,
        falsePositives: falsePositives.rows.length,
        cases: cases.rows.length,
        detectionRules: detectionRules.rows.length,
        incidents: incidents.rows.length,
        feedback: feedback.rows.length,
      },
      data: {
        scans: scans.rows.map((r) => parseJson(r.payload)),
        investigations: investigations.rows.map((r) => parseJson(r.payload)),
        threatIntel: threatIntel.rows.map((r) => parseJson(r.payload)),
        falsePositives: falsePositives.rows.map((r) => parseJson(r.payload)),
        cases: cases.rows.map((r) => parseJson(r.payload)),
        detectionRules: detectionRules.rows.map((r) => parseJson(r.payload)),
        incidents: incidents.rows.map((r) => parseJson(r.payload)),
        feedback: feedback.rows.map((r) => parseJson(r.payload)),
        scannerSettings: scannerSettings.rows[0]
          ? parseJson(scannerSettings.rows[0].payload)
          : DEFAULT_SCANNER_SETTINGS,
      },
    };

    const serialized = JSON.stringify(snapshotDocument);
    const sha = crypto.createHash('sha256').update(serialized).digest('hex');
    const kb = Math.max(1, Math.round(Buffer.byteLength(serialized, 'utf8') / 1024));

    const snapshot: BackupSnapshot = {
      id,
      timestamp: now,
      size: kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb} KB`,
      type: 'PostgreSQL Logical Snapshot',
      status: 'verified',
      checksum: `sha256:${sha.slice(0, 12)}...${sha.slice(-4)}`,
    };

    await client.query(
      'INSERT INTO backups (id, timestamp, payload, snapshot_data) VALUES ($1, $2, $3::jsonb, $4::jsonb)',
      [snapshot.id, snapshot.timestamp, JSON.stringify(snapshot), serialized]
    );

    return snapshot;
  });
}

export async function dbGetScannerSettings(): Promise<ScannerSettings> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    "SELECT payload FROM scanner_settings WHERE id = 'default' LIMIT 1"
  );
  if (!res.rows[0]) return DEFAULT_SCANNER_SETTINGS;
  return {
    ...DEFAULT_SCANNER_SETTINGS,
    ...parseJson<Partial<ScannerSettings>>(res.rows[0].payload),
  };
}

export async function dbUpdateScannerSettings(
  settings: Partial<ScannerSettings>
): Promise<ScannerSettings> {
  await ensureDbReady();
  const pool = getPool();
  const current = await dbGetScannerSettings();
  const merged = { ...current, ...settings };
  await pool.query(
    `INSERT INTO scanner_settings (id, payload) VALUES ('default', $1::jsonb)
     ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`,
    [JSON.stringify(merged)]
  );
  const days = Number(merged.historyRetentionDays);
  if (Number.isFinite(days) && days > 0) {
    await dbPruneExpiredScans(days);
  }
  return merged;
}

export async function dbResetScannerSettings(): Promise<ScannerSettings> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
    `INSERT INTO scanner_settings (id, payload) VALUES ('default', $1::jsonb)
     ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`,
    [JSON.stringify(DEFAULT_SCANNER_SETTINGS)]
  );
  return DEFAULT_SCANNER_SETTINGS;
}

export async function dbListFeedback(userId?: string): Promise<FeedbackItem[]> {
  if (userId) {
    return parsePayloads<FeedbackItem>(
      'SELECT payload FROM feedback WHERE user_id = $1 ORDER BY date DESC',
      [userId]
    );
  }
  return parsePayloads<FeedbackItem>('SELECT payload FROM feedback ORDER BY date DESC');
}

export async function dbUpdateFeedback(
  id: string,
  updates: Partial<FeedbackItem>
): Promise<FeedbackItem | null> {
  await ensureDbReady();
  const pool = getPool();
  const res = await pool.query<{ payload: unknown }>(
    'SELECT payload FROM feedback WHERE id = $1 LIMIT 1',
    [id]
  );
  if (!res.rows[0]) return null;
  const merged = { ...parseJson<FeedbackItem>(res.rows[0].payload), ...updates, id };
  await pool.query('UPDATE feedback SET status = $1, payload = $2::jsonb WHERE id = $3', [
    merged.status,
    JSON.stringify(merged),
    id,
  ]);
  return merged;
}

export async function dbAddFeedback(item: FeedbackItem, userId?: string): Promise<FeedbackItem> {
  await ensureDbReady();
  const pool = getPool();
  await pool.query(
    `INSERT INTO feedback (id, user_id, status, date, payload)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       user_id = EXCLUDED.user_id,
       status = EXCLUDED.status,
       date = EXCLUDED.date,
       payload = EXCLUDED.payload`,
    [item.id, userId ?? null, item.status, item.date, JSON.stringify(item)]
  );
  return item;
}

/* ── PASSWORD RESET TOKENS ──────────────────────────────── */
export async function dbCreatePasswordResetToken(params: {
  userId: string;
  tokenHash: string;
  expiresAt: string;
}): Promise<string> {
  await ensureDbReady();
  const id = `prt-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  await withTransaction(async (client) => {
    await client.query(
      'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL',
      [params.userId]
    );
    await client.query(
      `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [id, params.userId, params.tokenHash, params.expiresAt]
    );
  });
  return id;
}

export async function dbConsumePasswordResetToken(params: {
  tokenHash: string;
  newPasswordHash: string;
}): Promise<
  | { ok: true; userId: string; email: string }
  | { ok: false; reason: 'invalid' | 'expired' | 'used' }
> {
  await ensureDbReady();
  return withTransaction(async (client) => {
    const res = await client.query<{
      id: string;
      user_id: string;
      expires_at: unknown;
      used_at: unknown;
    }>(
      'SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = $1 FOR UPDATE',
      [params.tokenHash]
    );

    const row = res.rows[0];
    if (!row) {
      return { ok: false, reason: 'invalid' };
    }
    if (row.used_at) {
      return { ok: false, reason: 'used' };
    }
    const expiresMs = new Date(toIso(row.expires_at)).getTime();
    if (Number.isNaN(expiresMs) || expiresMs <= Date.now()) {
      return { ok: false, reason: 'expired' };
    }

    await client.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [row.id]);
    await client.query('UPDATE users SET password_hash = $1, last_active = NOW() WHERE id = $2', [
      params.newPasswordHash,
      row.user_id,
    ]);

    const userRes = await client.query<{ email: string }>(
      'SELECT email FROM users WHERE id = $1 LIMIT 1',
      [row.user_id]
    );

    return {
      ok: true,
      userId: row.user_id,
      email: userRes.rows[0]?.email ?? '',
    };
  });
}

export async function dbGetFullState() {
  await ensureDbReady();
  const [
    scans,
    investigations,
    threatIntel,
    falsePositives,
    cases,
    users,
    detectionRules,
    integrations,
    auditLogs,
    models,
    datasets,
    incidents,
    messagingAlerts,
    browserEvents,
    backups,
    scannerSettings,
    feedback,
  ] = await Promise.all([
    dbListScans(),
    dbListInvestigations(),
    dbListThreatIntel(),
    dbListFalsePositives(),
    dbListCases(),
    dbListUsers(),
    dbListDetectionRules(),
    dbListIntegrations(),
    dbListAuditLogs(),
    dbListModels(),
    dbListDatasets(),
    dbListIncidents(),
    dbListMessagingAlerts(),
    dbListBrowserEvents(),
    dbListBackups(),
    dbGetScannerSettings(),
    dbListFeedback(),
  ]);

  return {
    scans,
    investigations,
    threatIntel,
    falsePositives,
    cases,
    users,
    detectionRules,
    integrations,
    auditLogs,
    models,
    datasets,
    incidents,
    messagingAlerts,
    browserEvents,
    backups,
    scannerSettings,
    feedback,
  };
}
