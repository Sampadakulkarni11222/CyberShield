import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateFalsePositive, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['analyst', 'admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateFalsePositive(params.id, {
      ...body,
      reviewedBy: body.reviewedBy || user.name,
      reviewedAt: body.reviewedAt || new Date().toISOString(),
    });
    if (!updated) {
      return NextResponse.json({ error: 'False-positive report not found.' }, { status: 404 });
    }

    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'FALSE_POSITIVE_REVIEWED',
      target: params.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Decision: ${updated.status}`,
    });

    return NextResponse.json({ falsePositive: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update appeal.' }, { status: 400 });
  }
}
