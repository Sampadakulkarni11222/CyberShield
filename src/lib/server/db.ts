import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  ScanRecord,
  InvestigationRecord,
  ThreatIntelIndicator,
  FalsePositiveReport,
  AnalystCase,
  AdminUser,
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

export interface StoredUser extends AdminUser {
  passwordHash: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'cybershield.db');

declare global {
  // eslint-disable-next-line no-var
  var __cybershieldDb: DatabaseSync | undefined;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL,
      scansCount INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      lastActive TEXT NOT NULL,
      twoFactorEnabled INTEGER NOT NULL DEFAULT 0,
      department TEXT
    );

    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      scanNumber TEXT NOT NULL,
      category TEXT NOT NULL,
      target TEXT NOT NULL,
      riskLevel TEXT NOT NULL,
      riskScore INTEGER NOT NULL,
      timestamp TEXT NOT NULL,
      userId TEXT,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS investigations (
      id TEXT PRIMARY KEY,
      scanId TEXT NOT NULL,
      riskLevel TEXT NOT NULL,
      reviewStatus TEXT NOT NULL,
      priority TEXT NOT NULL,
      lastActivity TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS threat_intel (
      id TEXT PRIMARY KEY,
      indicator TEXT NOT NULL,
      type TEXT NOT NULL,
      risk TEXT NOT NULL,
      status TEXT NOT NULL,
      lastUpdated TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS false_positives (
      id TEXT PRIMARY KEY,
      scanId TEXT NOT NULL,
      status TEXT NOT NULL,
      submittedAt TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cases (
      id TEXT PRIMARY KEY,
      priority TEXT NOT NULL,
      status TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS detection_rules (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      status TEXT NOT NULL,
      lastModified TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS integrations (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      lastSync TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      actor TEXT NOT NULL,
      actorRole TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      status TEXT NOT NULL,
      ipAddress TEXT NOT NULL,
      details TEXT
    );

    CREATE TABLE IF NOT EXISTS models (
      id TEXT PRIMARY KEY,
      deploymentStatus TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS datasets (
      id TEXT PRIMARY KEY,
      validationStatus TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      severity TEXT NOT NULL,
      status TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messaging_alerts (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      status TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS browser_events (
      id TEXT PRIMARY KEY,
      riskLevel TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS backups (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scanner_settings (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      date TEXT NOT NULL,
      payload TEXT NOT NULL
    );
  `);
}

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
  { id: 'SNP-20261028-01', timestamp: '2026-10-28T04:00:00Z', size: '4.8 GB', type: 'Full System & Cold Vault', status: 'verified', checksum: 'sha256:88fa29c...102a' },
  { id: 'SNP-20261027-01', timestamp: '2026-10-27T04:00:00Z', size: '1.2 GB', type: 'Incremental Telemetry', status: 'success', checksum: 'sha256:71bc44e...991c' },
  { id: 'SNP-20261026-01', timestamp: '2026-10-26T04:00:00Z', size: '1.1 GB', type: 'Incremental Telemetry', status: 'success', checksum: 'sha256:32ad10f...445e' },
];

const INITIAL_FEEDBACK: FeedbackItem[] = [
  {
    id: 'fb-001',
    user: 'alex.rivera@cybershield.demo',
    date: '2026-10-28',
    category: 'url',
    message: 'The URL scanner caught a PayPal phishing link that bypassed our browser filter! Very clear breakdown of the Telegram exfiltration.',
    rating: 5,
    status: 'reviewed',
  },
  {
    id: 'fb-002',
    user: 'sophia.patel@acme-enterprises.org',
    date: '2026-10-27',
    category: 'email',
    message: 'The BEC explanation was helpful for our finance desk. Adding executive voice verification instructions was a great recommendation.',
    rating: 5,
    status: 'reviewed',
  },
  {
    id: 'fb-003',
    user: 'j.sterling@external-contractor.com',
    date: '2026-10-25',
    category: 'file',
    message: 'My deployment script was flagged for obfuscated PowerShell. I filed a false positive with our developer cert details.',
    rating: 3,
    status: 'action_taken',
  },
  {
    id: 'fb-004',
    user: 'marcus.v@acmecorp.internal',
    date: '2026-10-24',
    category: 'image',
    message: 'The parking meter QR code scan gave me confidence not to pay through the fake sticker. Saved me from credit card theft.',
    rating: 5,
    status: 'pending',
  },
];

function seedDatabase(db: DatabaseSync, forceReset = false) {
  if (forceReset) {
    const tables = [
      'users', 'scans', 'investigations', 'threat_intel', 'false_positives',
      'cases', 'detection_rules', 'integrations', 'audit_logs', 'models',
      'datasets', 'incidents', 'messaging_alerts', 'browser_events',
      'backups', 'scanner_settings', 'feedback',
    ];
    for (const t of tables) {
      db.exec(`DELETE FROM ${t};`);
    }
  }

  const hasRows = (table: string) =>
    (db.prepare(`SELECT COUNT(*) as cnt FROM ${table}`).get() as { cnt: number }).cnt > 0;

  // Seed newly introduced tables independently so upgrades to an existing DB populate safely
  if (!hasRows('backups')) {
    const insertBackup = db.prepare(`INSERT INTO backups (id, timestamp, payload) VALUES (?, ?, ?)`);
    for (const bk of INITIAL_BACKUPS) {
      insertBackup.run(bk.id, bk.timestamp, JSON.stringify(bk));
    }
  }
  if (!hasRows('scanner_settings')) {
    db.prepare(`INSERT INTO scanner_settings (id, payload) VALUES ('default', ?)`).run(
      JSON.stringify(DEFAULT_SCANNER_SETTINGS)
    );
  }
  if (!hasRows('feedback')) {
    const insertFeedback = db.prepare(`INSERT INTO feedback (id, status, date, payload) VALUES (?, ?, ?, ?)`);
    for (const fb of INITIAL_FEEDBACK) {
      insertFeedback.run(fb.id, fb.status, fb.date, JSON.stringify(fb));
    }
  }

  if (!forceReset && hasRows('users')) return;

  const demoPassHash = hashPasswordSync('Demo@1234');

  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, passwordHash, role, status, scansCount, createdAt, lastActive, twoFactorEnabled, department)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const u of INITIAL_USERS) {
    insertUser.run(
      u.id,
      u.name,
      u.email.toLowerCase(),
      demoPassHash,
      u.role,
      u.status,
      u.scansCount,
      u.createdAt,
      u.lastActive,
      u.twoFactorEnabled ? 1 : 0,
      u.department ?? null
    );
  }

  const insertScan = db.prepare(`
    INSERT INTO scans (id, scanNumber, category, target, riskLevel, riskScore, timestamp, userId, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const s of INITIAL_SCANS) {
    insertScan.run(s.id, s.scanNumber, s.category, s.target, s.riskLevel, s.riskScore, s.timestamp, 'usr-001', JSON.stringify(s));
  }

  const insertInv = db.prepare(`
    INSERT INTO investigations (id, scanId, riskLevel, reviewStatus, priority, lastActivity, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const inv of INITIAL_INVESTIGATIONS) {
    insertInv.run(inv.id, inv.scanId, inv.riskLevel, inv.reviewStatus, inv.priority, inv.lastActivity, JSON.stringify(inv));
  }

  const insertIntel = db.prepare(`
    INSERT INTO threat_intel (id, indicator, type, risk, status, lastUpdated, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const ti of INITIAL_THREAT_INTEL) {
    insertIntel.run(ti.id, ti.indicator, ti.type, ti.risk, ti.status, ti.lastUpdated, JSON.stringify(ti));
  }

  const insertFp = db.prepare(`
    INSERT INTO false_positives (id, scanId, status, submittedAt, payload)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const fp of INITIAL_FALSE_POSITIVES) {
    insertFp.run(fp.id, fp.scanId, fp.status, fp.submittedAt, JSON.stringify(fp));
  }

  const insertCase = db.prepare(`
    INSERT INTO cases (id, priority, status, updatedAt, payload)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const c of INITIAL_CASES) {
    insertCase.run(c.id, c.priority, c.status, c.updatedAt, JSON.stringify(c));
  }

  const insertRule = db.prepare(`
    INSERT INTO detection_rules (id, category, severity, status, lastModified, payload)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const r of INITIAL_DETECTION_RULES) {
    insertRule.run(r.id, r.category, r.severity, r.status, r.lastModified, JSON.stringify(r));
  }

  const insertInt = db.prepare(`
    INSERT INTO integrations (id, status, lastSync, payload)
    VALUES (?, ?, ?, ?)
  `);
  for (const integ of INITIAL_INTEGRATIONS) {
    insertInt.run(integ.id, integ.status, integ.lastSync, JSON.stringify(integ));
  }

  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (id, timestamp, actor, actorRole, action, target, status, ipAddress, details)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const log of INITIAL_AUDIT_LOGS) {
    insertAudit.run(log.id, log.timestamp, log.actor, log.actorRole, log.action, log.target, log.status, log.ipAddress, log.details ?? null);
  }

  const insertModel = db.prepare(`INSERT INTO models (id, deploymentStatus, payload) VALUES (?, ?, ?)`);
  for (const m of INITIAL_MODELS) {
    insertModel.run(m.id, m.deploymentStatus, JSON.stringify(m));
  }

  const insertDataset = db.prepare(`INSERT INTO datasets (id, validationStatus, payload) VALUES (?, ?, ?)`);
  for (const ds of INITIAL_DATASETS) {
    insertDataset.run(ds.id, ds.validationStatus, JSON.stringify(ds));
  }

  const insertIncident = db.prepare(`INSERT INTO incidents (id, severity, status, createdAt, payload) VALUES (?, ?, ?, ?, ?)`);
  for (const inc of INITIAL_INCIDENTS) {
    insertIncident.run(inc.id, inc.severity, inc.status, inc.createdAt, JSON.stringify(inc));
  }

  const insertMsg = db.prepare(`INSERT INTO messaging_alerts (id, platform, status, timestamp, payload) VALUES (?, ?, ?, ?, ?)`);
  for (const ma of INITIAL_MESSAGING_ALERTS) {
    insertMsg.run(ma.id, ma.platform, ma.status, ma.timestamp, JSON.stringify(ma));
  }

  const insertBrowser = db.prepare(`INSERT INTO browser_events (id, riskLevel, timestamp, payload) VALUES (?, ?, ?, ?)`);
  for (const be of INITIAL_BROWSER_EVENTS) {
    insertBrowser.run(be.id, be.riskLevel, be.timestamp, JSON.stringify(be));
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__cybershieldDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    seedDatabase(db, false);
    globalThis.__cybershieldDb = db;
  }
  return globalThis.__cybershieldDb;
}

export function dbResetSeedData() {
  const db = getDb();
  seedDatabase(db, true);
}

/* ── EMAIL ALIAS MAP FOR DEMO LOGINS ─────────────────────── */
const EMAIL_ALIASES: Record<string, string> = {
  'user@cybershield.demo': 'alex.rivera@cybershield.demo',
  'analyst@cybershield.demo': 'sarah.jenkins@cybershield.demo',
};

function rowToStoredUser(row: Record<string, unknown>): StoredUser {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.passwordHash),
    role: row.role as AdminUser['role'],
    status: row.status as AdminUser['status'],
    scansCount: Number(row.scansCount),
    createdAt: String(row.createdAt),
    lastActive: String(row.lastActive),
    twoFactorEnabled: Boolean(row.twoFactorEnabled),
    department: row.department ? String(row.department) : undefined,
  };
}

export function dbFindUserByEmail(email: string): StoredUser | null {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const resolved = EMAIL_ALIASES[normalized] || normalized;
  const row = db.prepare('SELECT * FROM users WHERE email = ? OR email = ?').get(normalized, resolved) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToStoredUser(row) : null;
}

export function dbFindUserById(id: string): StoredUser | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? rowToStoredUser(row) : null;
}

export function dbFindDemoUserByRole(role: 'user' | 'analyst' | 'admin'): StoredUser | null {
  const db = getDb();
  const targetEmail =
    role === 'admin'
      ? 'admin@cybershield.demo'
      : role === 'analyst'
      ? 'sarah.jenkins@cybershield.demo'
      : 'alex.rivera@cybershield.demo';
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(targetEmail) as Record<string, unknown> | undefined;
  if (row) return rowToStoredUser(row);
  const fallback = db.prepare('SELECT * FROM users WHERE role = ? LIMIT 1').get(role) as Record<string, unknown> | undefined;
  return fallback ? rowToStoredUser(fallback) : null;
}

export function dbCreateUser(params: {
  name: string;
  email: string;
  passwordHash: string;
  department?: string;
}): StoredUser {
  const db = getDb();
  const now = new Date().toISOString();
  const id = `usr-${Date.now()}`;
  const normalizedEmail = params.email.trim().toLowerCase();
  db.prepare(`
    INSERT INTO users (id, name, email, passwordHash, role, status, scansCount, createdAt, lastActive, twoFactorEnabled, department)
    VALUES (?, ?, ?, ?, 'user', 'active', 0, ?, ?, 0, ?)
  `).run(id, params.name.trim(), normalizedEmail, params.passwordHash, now, now, params.department ?? 'General User');
  return dbFindUserById(id)!;
}

export function dbUpdateUser(id: string, updates: Partial<AdminUser> & { passwordHash?: string }): StoredUser | null {
  const db = getDb();
  const existing = dbFindUserById(id);
  if (!existing) return null;

  const merged = {
    name: updates.name ?? existing.name,
    email: updates.email ? updates.email.toLowerCase() : existing.email,
    passwordHash: updates.passwordHash ?? existing.passwordHash,
    role: updates.role ?? existing.role,
    status: updates.status ?? existing.status,
    scansCount: updates.scansCount ?? existing.scansCount,
    lastActive: updates.lastActive ?? existing.lastActive,
    twoFactorEnabled: updates.twoFactorEnabled !== undefined ? updates.twoFactorEnabled : existing.twoFactorEnabled,
    department: updates.department !== undefined ? updates.department : existing.department,
  };

  db.prepare(`
    UPDATE users
    SET name = ?, email = ?, passwordHash = ?, role = ?, status = ?, scansCount = ?, lastActive = ?, twoFactorEnabled = ?, department = ?
    WHERE id = ?
  `).run(
    merged.name,
    merged.email,
    merged.passwordHash,
    merged.role,
    merged.status,
    merged.scansCount,
    merged.lastActive,
    merged.twoFactorEnabled ? 1 : 0,
    merged.department ?? null,
    id
  );

  return dbFindUserById(id);
}

export function dbListUsers(): AdminUser[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM users ORDER BY createdAt DESC').all() as Record<string, unknown>[];
  return rows.map((r) => {
    const { passwordHash: _pw, ...user } = rowToStoredUser(r);
    return user;
  });
}

/* ── GENERIC JSON PAYLOAD TABLE READERS ──────────────────── */
function parsePayloads<T>(sql: string): T[] {
  const db = getDb();
  const rows = db.prepare(sql).all() as { payload: string }[];
  return rows.map((r) => JSON.parse(r.payload) as T);
}

export function dbListScans(): ScanRecord[] {
  return parsePayloads<ScanRecord>('SELECT payload FROM scans ORDER BY timestamp DESC');
}

export function dbGetScanById(id: string): ScanRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM scans WHERE id = ?').get(id) as { payload: string } | undefined;
  return row ? (JSON.parse(row.payload) as ScanRecord) : null;
}

export function dbAddScan(scan: ScanRecord, userId?: string): ScanRecord {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO scans (id, scanNumber, category, target, riskLevel, riskScore, timestamp, userId, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(scan.id, scan.scanNumber, scan.category, scan.target, scan.riskLevel, scan.riskScore, scan.timestamp, userId ?? null, JSON.stringify(scan));

  if (userId) {
    db.prepare('UPDATE users SET scansCount = scansCount + 1, lastActive = ? WHERE id = ?').run(new Date().toISOString(), userId);
  }

  // Automatically create SOC investigation for high/medium risk detections
  if (scan.riskLevel === 'high' || scan.riskLevel === 'medium') {
    const existingInv = db.prepare('SELECT id FROM investigations WHERE scanId = ?').get(scan.id);
    if (!existingInv) {
      const inv: InvestigationRecord = {
        id: `inv-${Date.now()}`,
        scanId: scan.id,
        scanRecord: scan,
        target: scan.targetDisplay || scan.target,
        scanType: scan.category,
        riskLevel: scan.riskLevel,
        reviewStatus: 'needs_review',
        priority: scan.riskLevel === 'high' ? 'high' : 'medium',
        assignedAnalyst: 'Unassigned',
        firstSeen: scan.timestamp,
        lastActivity: scan.timestamp,
        notes: [],
        tags: [scan.category, scan.riskLevel === 'high' ? 'auto-escalated' : 'heuristic-flag'],
      };
      dbAddInvestigation(inv);
    }
  }

  return scan;
}

export function dbDeleteScan(id: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM scans WHERE id = ?').run(id);
  return res.changes > 0;
}

export function dbListInvestigations(): InvestigationRecord[] {
  return parsePayloads<InvestigationRecord>('SELECT payload FROM investigations ORDER BY lastActivity DESC');
}

export function dbAddInvestigation(inv: InvestigationRecord): InvestigationRecord {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO investigations (id, scanId, riskLevel, reviewStatus, priority, lastActivity, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(inv.id, inv.scanId, inv.riskLevel, inv.reviewStatus, inv.priority, inv.lastActivity, JSON.stringify(inv));
  return inv;
}

export function dbUpdateInvestigation(id: string, updates: Partial<InvestigationRecord>): InvestigationRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM investigations WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const existing = JSON.parse(row.payload) as InvestigationRecord;
  const merged: InvestigationRecord = { ...existing, ...updates, id };
  db.prepare(`
    UPDATE investigations SET riskLevel = ?, reviewStatus = ?, priority = ?, lastActivity = ?, payload = ? WHERE id = ?
  `).run(merged.riskLevel, merged.reviewStatus, merged.priority, merged.lastActivity, JSON.stringify(merged), id);
  return merged;
}

export function dbListThreatIntel(): ThreatIntelIndicator[] {
  return parsePayloads<ThreatIntelIndicator>('SELECT payload FROM threat_intel ORDER BY lastUpdated DESC');
}

export function dbAddThreatIntel(item: ThreatIntelIndicator): ThreatIntelIndicator {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO threat_intel (id, indicator, type, risk, status, lastUpdated, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(item.id, item.indicator, item.type, item.risk, item.status, item.lastUpdated, JSON.stringify(item));
  return item;
}

export function dbUpdateThreatIntel(id: string, updates: Partial<ThreatIntelIndicator>): ThreatIntelIndicator | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM threat_intel WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const merged = { ...(JSON.parse(row.payload) as ThreatIntelIndicator), ...updates, id };
  db.prepare(`
    UPDATE threat_intel SET indicator = ?, type = ?, risk = ?, status = ?, lastUpdated = ?, payload = ? WHERE id = ?
  `).run(merged.indicator, merged.type, merged.risk, merged.status, merged.lastUpdated, JSON.stringify(merged), id);
  return merged;
}

export function dbListFalsePositives(): FalsePositiveReport[] {
  return parsePayloads<FalsePositiveReport>('SELECT payload FROM false_positives ORDER BY submittedAt DESC');
}

export function dbAddFalsePositive(fp: FalsePositiveReport): FalsePositiveReport {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO false_positives (id, scanId, status, submittedAt, payload)
    VALUES (?, ?, ?, ?, ?)
  `).run(fp.id, fp.scanId, fp.status, fp.submittedAt, JSON.stringify(fp));

  const scan = dbGetScanById(fp.scanId);
  if (scan) {
    scan.reportedAsFalsePositive = true;
    db.prepare('UPDATE scans SET payload = ? WHERE id = ?').run(JSON.stringify(scan), scan.id);
  }
  return fp;
}

export function dbUpdateFalsePositive(id: string, updates: Partial<FalsePositiveReport>): FalsePositiveReport | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM false_positives WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const merged = { ...(JSON.parse(row.payload) as FalsePositiveReport), ...updates, id };
  db.prepare('UPDATE false_positives SET status = ?, payload = ? WHERE id = ?').run(merged.status, JSON.stringify(merged), id);
  return merged;
}

export function dbListCases(): AnalystCase[] {
  return parsePayloads<AnalystCase>('SELECT payload FROM cases ORDER BY updatedAt DESC');
}

export function dbAddCase(c: AnalystCase): AnalystCase {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO cases (id, priority, status, updatedAt, payload) VALUES (?, ?, ?, ?, ?)').run(
    c.id, c.priority, c.status, c.updatedAt, JSON.stringify(c)
  );
  return c;
}

export function dbUpdateCase(id: string, updates: Partial<AnalystCase>): AnalystCase | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM cases WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const merged = { ...(JSON.parse(row.payload) as AnalystCase), ...updates, id };
  db.prepare('UPDATE cases SET priority = ?, status = ?, updatedAt = ?, payload = ? WHERE id = ?').run(
    merged.priority, merged.status, merged.updatedAt, JSON.stringify(merged), id
  );
  return merged;
}

export function dbListDetectionRules(): DetectionRule[] {
  return parsePayloads<DetectionRule>('SELECT payload FROM detection_rules ORDER BY id ASC');
}

export function dbAddDetectionRule(rule: DetectionRule): DetectionRule {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO detection_rules (id, category, severity, status, lastModified, payload) VALUES (?, ?, ?, ?, ?, ?)').run(
    rule.id, rule.category, rule.severity, rule.status, rule.lastModified, JSON.stringify(rule)
  );
  return rule;
}

export function dbUpdateDetectionRule(id: string, updates: Partial<DetectionRule>): DetectionRule | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM detection_rules WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const merged = { ...(JSON.parse(row.payload) as DetectionRule), ...updates, id };
  db.prepare('UPDATE detection_rules SET category = ?, severity = ?, status = ?, lastModified = ?, payload = ? WHERE id = ?').run(
    merged.category, merged.severity, merged.status, merged.lastModified, JSON.stringify(merged), id
  );
  return merged;
}

export function dbListIntegrations(): SystemIntegration[] {
  return parsePayloads<SystemIntegration>('SELECT payload FROM integrations ORDER BY id ASC');
}

export function dbUpdateIntegration(id: string, updates: Partial<SystemIntegration>): SystemIntegration | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM integrations WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const merged = { ...(JSON.parse(row.payload) as SystemIntegration), ...updates, id };
  db.prepare('UPDATE integrations SET status = ?, lastSync = ?, payload = ? WHERE id = ?').run(
    merged.status, merged.lastSync, JSON.stringify(merged), id
  );
  return merged;
}

export function dbListAuditLogs(): AuditLogEntry[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM audit_logs ORDER BY timestamp DESC').all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    timestamp: String(r.timestamp),
    actor: String(r.actor),
    actorRole: r.actorRole as AuditLogEntry['actorRole'],
    action: String(r.action),
    target: String(r.target),
    status: r.status as AuditLogEntry['status'],
    ipAddress: String(r.ipAddress),
    details: r.details ? String(r.details) : undefined,
  }));
}

export function dbAddAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: string }): AuditLogEntry {
  const db = getDb();
  const full: AuditLogEntry = {
    id: entry.id || `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: entry.timestamp || new Date().toISOString(),
    actor: entry.actor,
    actorRole: entry.actorRole,
    action: entry.action,
    target: entry.target,
    status: entry.status,
    ipAddress: entry.ipAddress || '127.0.0.1',
    details: entry.details,
  };
  db.prepare(`
    INSERT INTO audit_logs (id, timestamp, actor, actorRole, action, target, status, ipAddress, details)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(full.id, full.timestamp, full.actor, full.actorRole, full.action, full.target, full.status, full.ipAddress, full.details ?? null);
  return full;
}

export function dbListModels(): ModelInfo[] {
  return parsePayloads<ModelInfo>('SELECT payload FROM models ORDER BY id ASC');
}

export function dbListDatasets(): DatasetInfo[] {
  return parsePayloads<DatasetInfo>('SELECT payload FROM datasets ORDER BY id ASC');
}

export function dbAddDataset(ds: DatasetInfo): DatasetInfo {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO datasets (id, validationStatus, payload) VALUES (?, ?, ?)').run(
    ds.id, ds.validationStatus, JSON.stringify(ds)
  );
  return ds;
}

export function dbDeleteDataset(id: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM datasets WHERE id = ?').run(id);
  return res.changes > 0;
}

export function dbListIncidents(): IncidentInfo[] {
  return parsePayloads<IncidentInfo>('SELECT payload FROM incidents ORDER BY createdAt DESC');
}

export function dbUpdateIncident(id: string, updates: Partial<IncidentInfo>): IncidentInfo | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM incidents WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const merged = { ...(JSON.parse(row.payload) as IncidentInfo), ...updates, id };
  db.prepare('UPDATE incidents SET severity = ?, status = ?, payload = ? WHERE id = ?').run(
    merged.severity, merged.status, JSON.stringify(merged), id
  );
  return merged;
}

export function dbListMessagingAlerts(): MessagingAlert[] {
  return parsePayloads<MessagingAlert>('SELECT payload FROM messaging_alerts ORDER BY timestamp DESC');
}

export function dbUpdateMessagingAlert(id: string, updates: Partial<MessagingAlert>): MessagingAlert | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM messaging_alerts WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const merged = { ...(JSON.parse(row.payload) as MessagingAlert), ...updates, id };
  db.prepare('UPDATE messaging_alerts SET status = ?, payload = ? WHERE id = ?').run(merged.status, JSON.stringify(merged), id);
  return merged;
}

export function dbListBrowserEvents(): BrowserProtectionEvent[] {
  return parsePayloads<BrowserProtectionEvent>('SELECT payload FROM browser_events ORDER BY timestamp DESC');
}

export function dbAddBrowserEvent(ev: BrowserProtectionEvent): BrowserProtectionEvent {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO browser_events (id, riskLevel, timestamp, payload) VALUES (?, ?, ?, ?)').run(
    ev.id, ev.riskLevel, ev.timestamp, JSON.stringify(ev)
  );
  return ev;
}

export function dbListBackups(): BackupSnapshot[] {
  return parsePayloads<BackupSnapshot>('SELECT payload FROM backups ORDER BY timestamp DESC');
}

export function dbCreateBackupSnapshot(): BackupSnapshot {
  const db = getDb();
  const backupDir = path.join(DATA_DIR, 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  const now = new Date().toISOString();
  const id = `SNP-${now.slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-4)}`;
  const destPath = path.join(backupDir, `${id}.db`);
  fs.copyFileSync(DB_PATH, destPath);
  const bytes = fs.readFileSync(destPath);
  const sha = crypto.createHash('sha256').update(bytes).digest('hex');
  const kb = Math.max(1, Math.round(bytes.length / 1024));

  const snapshot: BackupSnapshot = {
    id,
    timestamp: now,
    size: kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb} KB`,
    type: 'On-Demand SQLite Snapshot',
    status: 'verified',
    checksum: `sha256:${sha.slice(0, 12)}...${sha.slice(-4)}`,
  };
  db.prepare('INSERT INTO backups (id, timestamp, payload) VALUES (?, ?, ?)').run(
    snapshot.id, snapshot.timestamp, JSON.stringify(snapshot)
  );
  return snapshot;
}

export function dbGetScannerSettings(): ScannerSettings {
  const db = getDb();
  const row = db.prepare("SELECT payload FROM scanner_settings WHERE id = 'default'").get() as { payload: string } | undefined;
  if (!row) return DEFAULT_SCANNER_SETTINGS;
  return { ...DEFAULT_SCANNER_SETTINGS, ...(JSON.parse(row.payload) as Partial<ScannerSettings>) };
}

export function dbUpdateScannerSettings(settings: Partial<ScannerSettings>): ScannerSettings {
  const db = getDb();
  const merged = { ...dbGetScannerSettings(), ...settings };
  db.prepare("INSERT OR REPLACE INTO scanner_settings (id, payload) VALUES ('default', ?)").run(
    JSON.stringify(merged)
  );
  return merged;
}

export function dbResetScannerSettings(): ScannerSettings {
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO scanner_settings (id, payload) VALUES ('default', ?)").run(
    JSON.stringify(DEFAULT_SCANNER_SETTINGS)
  );
  return DEFAULT_SCANNER_SETTINGS;
}

export function dbListFeedback(): FeedbackItem[] {
  return parsePayloads<FeedbackItem>('SELECT payload FROM feedback ORDER BY date DESC');
}

export function dbUpdateFeedback(id: string, updates: Partial<FeedbackItem>): FeedbackItem | null {
  const db = getDb();
  const row = db.prepare('SELECT payload FROM feedback WHERE id = ?').get(id) as { payload: string } | undefined;
  if (!row) return null;
  const merged = { ...(JSON.parse(row.payload) as FeedbackItem), ...updates, id };
  db.prepare('UPDATE feedback SET status = ?, payload = ? WHERE id = ?').run(merged.status, JSON.stringify(merged), id);
  return merged;
}

export function dbAddFeedback(item: FeedbackItem): FeedbackItem {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO feedback (id, status, date, payload) VALUES (?, ?, ?, ?)').run(
    item.id, item.status, item.date, JSON.stringify(item)
  );
  return item;
}

export function dbGetFullState() {
  return {
    scans: dbListScans(),
    investigations: dbListInvestigations(),
    threatIntel: dbListThreatIntel(),
    falsePositives: dbListFalsePositives(),
    cases: dbListCases(),
    users: dbListUsers(),
    detectionRules: dbListDetectionRules(),
    integrations: dbListIntegrations(),
    auditLogs: dbListAuditLogs(),
    models: dbListModels(),
    datasets: dbListDatasets(),
    incidents: dbListIncidents(),
    messagingAlerts: dbListMessagingAlerts(),
    browserEvents: dbListBrowserEvents(),
    backups: dbListBackups(),
    scannerSettings: dbGetScannerSettings(),
    feedback: dbListFeedback(),
  };
}
