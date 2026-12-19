export interface MigrationDefinition {
  id: string;
  sql: string;
}

export const INITIAL_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'analyst', 'admin')),
  status TEXT NOT NULL CHECK (status IN ('active', 'suspended', 'pending')),
  scans_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_active TIMESTAMPTZ,
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  department TEXT,
  preferences JSONB NOT NULL DEFAULT '{"plainEnglishMode":true,"autoWarnHighRisk":true,"emailAlerts":true}'::jsonb
);

CREATE TABLE IF NOT EXISTS scans (
  id TEXT PRIMARY KEY,
  scan_number TEXT NOT NULL,
  category TEXT NOT NULL,
  target TEXT NOT NULL,
  risk_level TEXT NOT NULL,
  risk_score INTEGER NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS investigations (
  id TEXT PRIMARY KEY,
  scan_id TEXT NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
  risk_level TEXT NOT NULL,
  review_status TEXT NOT NULL,
  priority TEXT NOT NULL,
  last_activity TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS threat_intel (
  id TEXT PRIMARY KEY,
  indicator TEXT NOT NULL,
  type TEXT NOT NULL,
  risk TEXT NOT NULL,
  status TEXT NOT NULL,
  last_updated TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS false_positives (
  id TEXT PRIMARY KEY,
  scan_id TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS detection_rules (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  status TEXT NOT NULL,
  last_modified TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS integrations (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  last_sync TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL,
  actor TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  status TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  details TEXT
);

CREATE TABLE IF NOT EXISTS models (
  id TEXT PRIMARY KEY,
  deployment_status TEXT NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS datasets (
  id TEXT PRIMARY KEY,
  validation_status TEXT NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS incidents (
  id TEXT PRIMARY KEY,
  severity TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS messaging_alerts (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  status TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS browser_events (
  id TEXT PRIMARY KEY,
  risk_level TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS backups (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL,
  snapshot_data JSONB
);

CREATE TABLE IF NOT EXISTS scanner_settings (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL,
  date TEXT NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_scans_user_ts ON scans (user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_scans_ts ON scans (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_investigations_scan_id ON investigations (scan_id);
CREATE INDEX IF NOT EXISTS idx_investigations_last_activity ON investigations (last_activity DESC);
CREATE INDEX IF NOT EXISTS idx_threat_intel_status_type ON threat_intel (status, type);
CREATE INDEX IF NOT EXISTS idx_false_positives_user_ts ON false_positives (user_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_false_positives_scan_id ON false_positives (scan_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ts ON audit_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_password_reset_token_hash ON password_reset_tokens (token_hash);
CREATE INDEX IF NOT EXISTS idx_password_reset_user_id ON password_reset_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window_start ON rate_limits (window_start);
`;

export const MIGRATIONS: MigrationDefinition[] = [
  {
    id: '001_initial_schema',
    sql: INITIAL_SCHEMA_SQL,
  },
];
