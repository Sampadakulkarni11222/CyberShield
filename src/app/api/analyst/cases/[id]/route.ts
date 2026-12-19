import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateCase, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['analyst', 'admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateCase(params.id, {
      ...body,
      updatedAt: body.updatedAt || new Date().toISOString(),
    });
    if (!updated) {
      return NextResponse.json({ error: 'Case not found.' }, { status: 404 });
    }

    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'SOC_CASE_UPDATED',
      target: params.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Status: ${updated.status} | Priority: ${updated.priority}`,
    });

    return NextResponse.json({ case: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update case.' }, { status: 400 });
  }
}
