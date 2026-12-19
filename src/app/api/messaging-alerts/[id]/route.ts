import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateMessagingAlert, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateMessagingAlert(params.id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Messaging alert not found.' }, { status: 404 });
    }

    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'MESSAGING_ALERT_UPDATED',
      target: params.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Status -> ${updated.status}`,
    });

    return NextResponse.json({ alert: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update messaging alert.' }, { status: 400 });
  }
}
