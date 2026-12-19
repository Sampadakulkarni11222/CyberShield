import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateThreatIntel, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['analyst', 'admin'], req);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateThreatIntel(params.id, {
      ...body,
      lastUpdated: new Date().toISOString(),
    });
    if (!updated) {
      return NextResponse.json({ error: 'IOC indicator not found.' }, { status: 404 });
    }
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'THREAT_INTEL_UPDATED',
      target: updated.indicator,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Status -> ${updated.status}`,
    });
    return NextResponse.json({ threatIntel: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update IOC.' }, { status: 400 });
  }
}
