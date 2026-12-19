import { NextRequest, NextResponse } from 'next/server';
import { inspectUrlServer } from '@/lib/server/scanners';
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
      const urlPerMin = Math.max(1, Number(settings.urlRateLimitPerMin) || 60);
      const rl = await enforceRateLimit({
        key: `scan:url:user:${auth.user.id}`,
        limit: urlPerMin,
        windowSeconds: 60,
      });
      if (!rl.allowed) {
        return rateLimitExceededResponse(rl, 'URL scanner per-minute quota exceeded');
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
    const url = String(body?.url || '').trim();
    if (!url || !/^https?:\/\//i.test(url) || url.length > 2048) {
      return NextResponse.json(
        { error: 'Please provide a valid URL (max 2048 chars) including http:// or https://.' },
        { status: 400 }
      );
    }

    const scan = await withScannerTimeout(inspectUrlServer(url));

    if (auth) {
      await dbAddScan(scan, auth.user.id);
      await dbAddAuditLog({
        actor: auth.user.email,
        actorRole: auth.user.role,
        action: 'URL_SCAN_EXECUTED',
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
    return NextResponse.json({ error: 'Invalid URL format or inspection failure.' }, { status: 400 });
  }
}
