#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
if (!databaseUrl) {
  console.error('ERROR: DATABASE_URL is required to run PostgreSQL migrations.');
  process.exit(1);
}

const schemaPath = path.resolve(
  process.cwd(),
  'src/lib/server/migrations/001_initial_schema.sql'
);
const sql = fs.readFileSync(schemaPath, 'utf8');

function resolveSsl(url) {
  const lower = url.toLowerCase();
  if (lower.includes('sslmode=disable') || process.env.PGSSL === 'false') return false;
  if (
    (lower.includes('localhost') || lower.includes('127.0.0.1')) &&
    process.env.PGSSL !== 'true' &&
    !lower.includes('sslmode=require')
  ) {
    return false;
  }
  return { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED === 'true' };
}

async function run() {
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: resolveSsl(databaseUrl),
    max: 2,
  });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query(
      "INSERT INTO schema_migrations (id) VALUES ('001_initial_schema') ON CONFLICT (id) DO NOTHING"
    );
    await client.query('COMMIT');
    console.log('[CyberShield] PostgreSQL schema migration 001_initial_schema applied successfully.');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[CyberShield] Migration failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
