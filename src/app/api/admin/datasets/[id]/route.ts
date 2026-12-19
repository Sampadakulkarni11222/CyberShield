import { NextRequest, NextResponse } from 'next/server';
import { dbDeleteDataset, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  const deleted = await dbDeleteDataset(params.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Dataset not found.' }, { status: 404 });
  }

  await dbAddAuditLog({
    actor: user.email,
    actorRole: user.role,
    action: 'DATASET_DELETED',
    target: params.id,
    status: 'warning',
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ success: true });
}
