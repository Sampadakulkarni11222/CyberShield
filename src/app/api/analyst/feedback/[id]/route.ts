import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateFeedback, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['analyst', 'admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateFeedback(params.id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Feedback item not found.' }, { status: 404 });
    }
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'FEEDBACK_STATUS_UPDATED',
      target: params.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Status -> ${updated.status}`,
    });
    return NextResponse.json({ feedback: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update feedback.' }, { status: 400 });
  }
}
