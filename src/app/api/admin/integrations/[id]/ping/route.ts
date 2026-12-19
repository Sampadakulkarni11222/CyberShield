import { NextRequest, NextResponse } from 'next/server';
import { dbListIntegrations, dbUpdateIntegration, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { validateEnvironment } from '@/lib/server/env';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  const started = Date.now();
  const list = await dbListIntegrations();
  const current = list.find((i) => i.id === params.id);
  if (!current) {
    return NextResponse.json({ error: 'Integration not found.' }, { status: 404 });
  }

  const env = validateEnvironment().configuredIntegrations;
  let configured = false;
  if (current.category === 'url_reputation') {
    configured = env.virusTotal || env.googleSafeBrowsing;
  } else if (current.category === 'antivirus') {
    configured = env.virusTotal;
  } else if (current.category === 'threat_intel') {
    configured = env.alienVaultOtx || env.abuseIpDb;
  } else if (current.category === 'storage') {
    configured = env.database;
  } else if (current.category === 'ai_inference') {
    configured = Boolean(process.env.HOSTED_AI_ENDPOINT?.trim() && process.env.HOSTED_AI_API_KEY?.trim());
  }

  const latencyMs = Math.max(1, Date.now() - started);
  const updated = await dbUpdateIntegration(params.id, {
    lastSync: new Date().toISOString(),
    latencyMs,
    status: configured ? 'connected' : 'needs_configuration',
  });

  if (!updated) {
    return NextResponse.json({ error: 'Integration not found.' }, { status: 404 });
  }

  await dbAddAuditLog({
    actor: user.email,
    actorRole: user.role,
    action: 'INTEGRATION_HEALTH_PING',
    target: updated.name,
    status: updated.status === 'connected' ? 'success' : 'warning',
    ipAddress: getClientIp(req),
    details: `Status: ${updated.status} | Check latency ${latencyMs} ms`,
  });

  return NextResponse.json({ integration: updated });
}
