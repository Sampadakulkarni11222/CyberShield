import { NextRequest, NextResponse } from 'next/server';
import { inspectUrlServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog } from '@/lib/server/db';
import { getRequestSession, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = String(body?.url || '').trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { error: 'Please provide a valid URL including http:// or https://.' },
        { status: 400 }
      );
    }

    const scan = await inspectUrlServer(url);
    const auth = await getRequestSession();

    if (auth) {
      dbAddScan(scan, auth.user.id);
      dbAddAuditLog({
        actor: auth.user.email,
        actorRole: auth.user.role,
        action: 'URL_SCAN_EXECUTED',
        target: scan.targetDisplay,
        status: 'success',
        ipAddress: getClientIp(req),
        details: `Score ${scan.riskScore}/100 (${scan.riskLevel})`,
      });
    }

    return NextResponse.json({ scan, saved: Boolean(auth) });
  } catch {
    return NextResponse.json({ error: 'Invalid URL format or inspection failure.' }, { status: 400 });
  }
}
