import { NextRequest, NextResponse } from 'next/server';
import { inspectWhatsappServer } from '@/lib/server/scanners';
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
      key: `scan:whatsapp:user:${user.id}`,
      limit: Math.max(1, Number(settings.urlRateLimitPerMin) || 60),
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, 'WhatsApp scanner rate limit exceeded');
    }

    const body = await req.json();
    const mode = body?.mode === 'link' ? 'link' : 'message';
    const content = String(body?.content || '').trim();
    if (!content || content.length > 20_000) {
      return NextResponse.json({ error: 'Message text or link (max 20,000 chars) is required.' }, { status: 400 });
    }

    const scan = await withScannerTimeout(inspectWhatsappServer({ mode, content }));
    await dbAddScan(scan, user.id);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'WHATSAPP_SCAN_EXECUTED',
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
    return NextResponse.json({ error: 'WhatsApp inspection failed.' }, { status: 400 });
  }
}
