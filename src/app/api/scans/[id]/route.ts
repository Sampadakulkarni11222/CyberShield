import { NextRequest, NextResponse } from 'next/server';
import { dbDeleteScan, dbAddAuditLog, dbGetScanById } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  const existing = dbGetScanById(params.id);
  if (!existing) {
    return NextResponse.json({ error: 'Scan record not found.' }, { status: 404 });
  }

  dbDeleteScan(params.id);
  dbAddAuditLog({
    actor: user.email,
    actorRole: user.role,
    action: 'SCAN_RECORD_DELETED',
    target: existing.scanNumber,
    status: 'success',
    ipAddress: getClientIp(req),
    details: `Deleted scan ${existing.targetDisplay}`,
  });

  return NextResponse.json({ success: true });
}
