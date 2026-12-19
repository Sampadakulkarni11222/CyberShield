import { NextRequest, NextResponse } from 'next/server';
import { inspectImageQrServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog } from '@/lib/server/db';
import { getRequestSession, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sourceName = String(body?.sourceName || 'QR_Upload.png').trim();
    const dimensions = body?.dimensions ? String(body.dimensions) : undefined;
    const qrPayload = body?.qrPayload !== undefined && body?.qrPayload !== null ? String(body.qrPayload) : null;

    const scan = await inspectImageQrServer({ sourceName, dimensions, qrPayload });
    const auth = await getRequestSession();

    if (auth) {
      dbAddScan(scan, auth.user.id);
      dbAddAuditLog({
        actor: auth.user.email,
        actorRole: auth.user.role,
        action: 'QR_IMAGE_SCAN_EXECUTED',
        target: scan.targetDisplay,
        status: 'success',
        ipAddress: getClientIp(req),
        details: `Score ${scan.riskScore}/100 (${scan.riskLevel})`,
      });
    }

    return NextResponse.json({ scan, saved: Boolean(auth) });
  } catch {
    return NextResponse.json({ error: 'QR / image inspection failed.' }, { status: 400 });
  }
}
