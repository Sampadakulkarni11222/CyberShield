import { NextResponse } from 'next/server';
import { validateEnvironment } from '@/lib/server/env';
import { checkPostgresHealth } from '@/lib/server/pgPool';
import { ensureDbReady } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const env = validateEnvironment();
  let dbStatus: { ok: boolean; latencyMs: number; error?: string } = {
    ok: false,
    latencyMs: 0,
    error: 'Skipped: DATABASE_URL not configured',
  };

  if (env.configuredIntegrations.database || globalThis.__cybershieldCustomPool) {
    try {
      await ensureDbReady();
      dbStatus = await checkPostgresHealth();
    } catch (err) {
      dbStatus = {
        ok: false,
        latencyMs: 0,
        error: err instanceof Error ? err.message : 'Initialization failed',
      };
    }
  }

  const healthy = env.valid && dbStatus.ok;
  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      database: dbStatus,
      environment: {
        valid: env.valid,
        missingRequired: env.missingRequired,
        warningsCount: env.warnings.length,
        integrations: env.configuredIntegrations,
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
