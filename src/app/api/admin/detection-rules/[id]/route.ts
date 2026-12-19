import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateDetectionRule, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateDetectionRule(params.id, {
      ...body,
      lastModified: body.lastModified || new Date().toISOString(),
    });
    if (!updated) {
      return NextResponse.json({ error: 'Detection rule not found.' }, { status: 404 });
    }

    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'DETECTION_RULE_UPDATED',
      target: updated.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `${updated.name} -> ${updated.status} (${updated.severity})`,
    });

    return NextResponse.json({ rule: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update detection rule.' }, { status: 400 });
  }
}
