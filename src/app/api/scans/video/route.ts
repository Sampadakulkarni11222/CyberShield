import { NextRequest, NextResponse } from 'next/server';
import { inspectVideoServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const fileName = String(body?.name || '').trim();
    const fileSize = Number(body?.size || 0);
    if (!fileName) {
      return NextResponse.json({ error: 'Video file name is required.' }, { status: 400 });
    }

    const scan = inspectVideoServer({ fileName, fileSize });
    dbAddScan(scan, user.id);
    dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'VIDEO_SCAN_EXECUTED',
      target: fileName,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Score ${scan.riskScore}/100 (${scan.riskLevel})`,
    });

    return NextResponse.json({ scan });
  } catch {
    return NextResponse.json({ error: 'Video inspection failed.' }, { status: 400 });
  }
}
