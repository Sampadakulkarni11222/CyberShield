import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateIncident, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['admin'], req);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateIncident(params.id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Incident not found.' }, { status: 404 });
    }

    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'INCIDENT_UPDATED',
      target: params.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Status: ${updated.status}`,
    });

    return NextResponse.json({ incident: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update incident.' }, { status: 400 });
  }
}
