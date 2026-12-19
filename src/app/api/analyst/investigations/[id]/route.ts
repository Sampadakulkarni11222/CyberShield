import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateInvestigation, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['analyst', 'admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateInvestigation(params.id, {
      ...body,
      lastActivity: body.lastActivity || new Date().toISOString(),
    });
    if (!updated) {
      return NextResponse.json({ error: 'Investigation not found.' }, { status: 404 });
    }

    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'INVESTIGATION_UPDATED',
      target: params.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Status: ${updated.reviewStatus} | Notes: ${updated.notes.length}`,
    });

    return NextResponse.json({ investigation: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update investigation.' }, { status: 400 });
  }
}
