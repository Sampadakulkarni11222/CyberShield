import { NextRequest, NextResponse } from 'next/server';
import { dbListBackups, dbCreateBackupSnapshot, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function GET() {
  const { errorResponse } = await requireApiAuth(['admin']);
  if (errorResponse) return errorResponse;
  return NextResponse.json({ backups: await dbListBackups() });
}

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const snapshot = await dbCreateBackupSnapshot();
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'BACKUP_SNAPSHOT_CREATED',
      target: snapshot.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Size: ${snapshot.size} | ${snapshot.checksum}`,
    });
    return NextResponse.json({ backup: snapshot }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create PostgreSQL backup snapshot.' }, { status: 500 });
  }
}
