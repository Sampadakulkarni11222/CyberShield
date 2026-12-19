import { NextRequest, NextResponse } from 'next/server';
import { dbDeleteScan, dbAddAuditLog, dbGetScanWithOwner } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(undefined, req);
  if (errorResponse || !user) return errorResponse!;

  const existing = await dbGetScanWithOwner(params.id);
  if (!existing) {
    return NextResponse.json({ error: 'Scan record not found.' }, { status: 404 });
  }

  if (user.role === 'user' && existing.userId !== user.id) {
    return NextResponse.json({ error: 'You do not have permission to delete this scan.' }, { status: 403 });
  }

  await dbDeleteScan(params.id);
  await dbAddAuditLog({
    actor: user.email,
    actorRole: user.role,
    action: 'SCAN_RECORD_DELETED',
    target: existing.scan.scanNumber,
    status: 'success',
    ipAddress: getClientIp(req),
    details: `Deleted scan ${existing.scan.targetDisplay}`,
  });

  return NextResponse.json({ success: true });
}
