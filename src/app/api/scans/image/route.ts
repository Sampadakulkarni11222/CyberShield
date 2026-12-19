import { NextRequest, NextResponse } from 'next/server';
import { inspectImageQrServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog, dbGetScannerSettings } from '@/lib/server/db';
import { getRequestSession, getClientIp } from '@/lib/server/requestAuth';
import { enforceRateLimit, rateLimitExceededResponse } from '@/lib/server/rateLimit';
import { withScannerTimeout } from '@/lib/server/scannerPolicy';

export async function POST(req: NextRequest) {
  try {
    const auth = await getRequestSession(req);
    const ip = getClientIp(req);
    const settings = await dbGetScannerSettings();

    if (auth) {
      const limitPerMin = Math.max(1, Number(settings.urlRateLimitPerMin) || 60);
      const rl = await enforceRateLimit({
        key: `scan:image:user:${auth.user.id}`,
        limit: limitPerMin,
        windowSeconds: 60,
      });
      if (!rl.allowed) {
        return rateLimitExceededResponse(rl, 'QR/Image scanner per-minute quota exceeded');
      }
    } else {
      const guestPerHour = Math.max(1, Number(settings.guestScanLimitPerHour) || 10);
      const rl = await enforceRateLimit({
        key: `scan:guest:${ip}`,
        limit: guestPerHour,
        windowSeconds: 3600,
      });
      if (!rl.allowed) {
        return rateLimitExceededResponse(rl, 'Guest hourly scan limit exceeded');
      }
    }

    const body = await req.json();
    const sourceName = String(body?.sourceName || 'QR_Upload.png').trim().slice(0, 200);
    const dimensions = body?.dimensions ? String(body.dimensions).slice(0, 64) : undefined;
    const qrPayload =
      body?.qrPayload !== undefined && body?.qrPayload !== null
        ? String(body.qrPayload).slice(0, 4096)
        : null;

    const scan = await withScannerTimeout(inspectImageQrServer({ sourceName, dimensions, qrPayload }));

    if (auth) {
      await dbAddScan(scan, auth.user.id);
      await dbAddAuditLog({
        actor: auth.user.email,
        actorRole: auth.user.role,
        action: 'QR_IMAGE_SCAN_EXECUTED',
        target: scan.targetDisplay,
        status: 'success',
        ipAddress: ip,
        details: `Score ${scan.riskScore}/100 (${scan.riskLevel})`,
      });
    }

    return NextResponse.json({ scan, saved: Boolean(auth) });
  } catch (err) {
    if (err instanceof Error && err.name === 'ScannerTimeoutError') {
      return NextResponse.json({ error: err.message }, { status: 504 });
    }
    return NextResponse.json({ error: 'QR / image inspection failed.' }, { status: 400 });
  }
}
