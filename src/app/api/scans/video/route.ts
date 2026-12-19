import { NextRequest, NextResponse } from 'next/server';
import { inspectVideoServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog, dbGetScannerSettings } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { enforceRateLimit, rateLimitExceededResponse } from '@/lib/server/rateLimit';
import { validateFilePolicy, withScannerTimeout } from '@/lib/server/scannerPolicy';

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(undefined, req);
  if (errorResponse || !user) return errorResponse!;

  try {
    const settings = await dbGetScannerSettings();
    const rl = await enforceRateLimit({
      key: `scan:video:user:${user.id}`,
      limit: Math.max(1, Math.min(20, Number(settings.urlRateLimitPerMin) || 20)),
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, 'Video scanner rate limit exceeded');
    }

    const contentType = req.headers.get('content-type') || '';
    let fileName = '';
    let fileSize = 0;
    let buffer: Buffer | undefined;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const uploaded = formData.get('file');
      if (uploaded && uploaded instanceof File) {
        fileName = uploaded.name;
        fileSize = uploaded.size;
        const policy = await validateFilePolicy({
          fileName,
          fileSize,
          allowVideoExtensions: true,
        });
        if (!policy.ok) {
          return NextResponse.json({ error: policy.error }, { status: policy.status });
        }
        const ab = await uploaded.arrayBuffer();
        buffer = Buffer.from(ab);
      } else {
        fileName = String(formData.get('name') || '').trim();
        fileSize = Number(formData.get('size') || 0);
      }
    } else {
      const body = await req.json();
      fileName = String(body?.name || '').trim();
      fileSize = Number(body?.size || 0);
    }

    if (!fileName) {
      return NextResponse.json({ error: 'Video file name is required.' }, { status: 400 });
    }

    const policy = await validateFilePolicy({
      fileName,
      fileSize: Math.max(fileSize, buffer?.length ?? 0),
      allowVideoExtensions: true,
    });
    if (!policy.ok) {
      return NextResponse.json({ error: policy.error }, { status: policy.status });
    }

    const scan = await withScannerTimeout(inspectVideoServer({ fileName, fileSize, buffer }));
    await dbAddScan(scan, user.id);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'VIDEO_SCAN_EXECUTED',
      target: fileName,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Score ${scan.riskScore}/100 (${scan.riskLevel})`,
    });

    return NextResponse.json({ scan });
  } catch (err) {
    if (err instanceof Error && err.name === 'ScannerTimeoutError') {
      return NextResponse.json({ error: err.message }, { status: 504 });
    }
    return NextResponse.json({ error: 'Video inspection failed.' }, { status: 400 });
  }
}
