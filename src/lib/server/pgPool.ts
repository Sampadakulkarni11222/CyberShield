import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { getDatabaseUrl } from '@/lib/server/env';
import { logger } from '@/lib/server/logger';

export interface DbClientLike {
  query<R extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[]
  ): Promise<QueryResult<R>>;
  release?: () => void;
}

export interface DbPoolLike {
  query<R extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[]
  ): Promise<QueryResult<R>>;
  connect(): Promise<DbClientLike>;
  end?: () => Promise<void>;
}

declare global {
  // eslint-disable-next-line no-var
  var __cybershieldPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __cybershieldCustomPool: DbPoolLike | undefined;
  // eslint-disable-next-line no-var
  var __cybershieldDbReadyPromise: Promise<void> | undefined;
}

function resolveSslOption(connectionString: string): boolean | { rejectUnauthorized: boolean } {
  const lower = connectionString.toLowerCase();
  if (lower.includes('sslmode=disable')) {
    return false;
  }
  if (process.env.PGSSL === 'false') {
    return false;
  }
  const isLocal =
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('@postgres:');
  if (isLocal && process.env.PGSSL !== 'true' && !lower.includes('sslmode=require')) {
    return false;
  }
  return {
    rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED === 'true',
  };
}

function buildPoolConfig(rawConnectionString: string): {
  connectionString: string;
  ssl: boolean | { rejectUnauthorized: boolean };
} {
  const lower = rawConnectionString.toLowerCase();
  const ssl = resolveSslOption(rawConnectionString);

  try {
    const parsed = new URL(rawConnectionString);
    const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
    if (
      sslMode &&
      sslMode !== 'disable' &&
      sslMode !== 'verify-full' &&
      process.env.PGSSL_REJECT_UNAUTHORIZED !== 'true'
    ) {
      // Remove sslmode=require/prefer/verify-ca so pg-connection-string does not override `ssl` with verify-full on Supabase/Neon poolers
      parsed.searchParams.delete('sslmode');
      return { connectionString: parsed.toString(), ssl };
    }
  } catch {
    if (lower.includes('sslmode=require') && process.env.PGSSL_REJECT_UNAUTHORIZED !== 'true') {
      return {
        connectionString: rawConnectionString.replace(/([?&])sslmode=require(&?)/i, (_, p1, p2) => (p2 ? p1 : '')),
        ssl,
      };
    }
  }

  return { connectionString: rawConnectionString, ssl };
}

export function getPool(): DbPoolLike {
  if (globalThis.__cybershieldCustomPool) {
    return globalThis.__cybershieldCustomPool;
  }
  if (!globalThis.__cybershieldPgPool) {
    const rawConnectionString = getDatabaseUrl();
    const { connectionString, ssl } = buildPoolConfig(rawConnectionString);
    const pool = new Pool({
      connectionString,
      ssl,
      max: process.env.VERCEL ? 5 : 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (err) => {
      logger.error('pg_pool_idle_error', err);
    });
    globalThis.__cybershieldPgPool = pool;
  }
  return globalThis.__cybershieldPgPool;
}

export async function withTransaction<T>(
  fn: (client: DbClientLike) => Promise<T>
): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      logger.error('pg_rollback_error', rollbackErr);
    }
    throw err;
  } finally {
    if (typeof (client as PoolClient).release === 'function') {
      (client as PoolClient).release();
    }
  }
}

export async function checkPostgresHealth(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const started = Date.now();
  try {
    const pool = getPool();
    await pool.query('SELECT 1 AS ok');
    return { ok: true, latencyMs: Date.now() - started };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : 'Database connection failed',
    };
  }
}
