import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateIntegration, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  const latencyMs = Math.floor(8 + Math.random() * 25);
  const updated = dbUpdateIntegration(params.id, {
    lastSync: new Date().toISOString(),
    latencyMs,
  });

  if (!updated) {
    return NextResponse.json({ error: 'Integration not found.' }, { status: 404 });
  }

  dbAddAuditLog({
    actor: user.email,
    actorRole: user.role,
    action: 'INTEGRATION_HEALTH_PING',
    target: updated.name,
    status: updated.status === 'connected' ? 'success' : 'warning',
    ipAddress: getClientIp(req),
    details: `Heartbeat latency ${latencyMs} ms`,
  });

  return NextResponse.json({ integration: updated });
}
