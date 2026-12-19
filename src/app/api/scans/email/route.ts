import { NextRequest, NextResponse } from 'next/server';
import { inspectEmailServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog, dbGetScannerSettings } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { enforceRateLimit, rateLimitExceededResponse } from '@/lib/server/rateLimit';
import { withScannerTimeout } from '@/lib/server/scannerPolicy';

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(undefined, req);
  if (errorResponse || !user) return errorResponse!;

  try {
    const settings = await dbGetScannerSettings();
    const rl = await enforceRateLimit({
      key: `scan:email:user:${user.id}`,
      limit: Math.max(1, Number(settings.urlRateLimitPerMin) || 60),
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, 'Email scanner rate limit exceeded');
    }

    const body = await req.json();
    const sender = String(body?.sender || '').trim();
    const subject = String(body?.subject || '').trim();
    const emailBody = String(body?.body || '').trim();
    const rawEml = body?.rawEml ? String(body.rawEml).slice(0, 250_000) : undefined;

    if (!sender || !subject || !emailBody) {
      return NextResponse.json({ error: 'Sender, subject, and email body are required.' }, { status: 400 });
    }

    const scan = await withScannerTimeout(
      inspectEmailServer({ sender, subject, body: emailBody, rawEml })
    );
    await dbAddScan(scan, user.id);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'EMAIL_SCAN_EXECUTED',
      target: scan.targetDisplay,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Score ${scan.riskScore}/100 (${scan.riskLevel})`,
    });

    return NextResponse.json({ scan });
  } catch (err) {
    if (err instanceof Error && err.name === 'ScannerTimeoutError') {
      return NextResponse.json({ error: err.message }, { status: 504 });
    }
    return NextResponse.json({ error: 'Email inspection failed.' }, { status: 400 });
  }
}
