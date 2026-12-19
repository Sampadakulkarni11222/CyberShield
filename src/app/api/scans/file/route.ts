import { NextRequest, NextResponse } from 'next/server';
import { inspectFileServer } from '@/lib/server/scanners';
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
      key: `scan:file:user:${user.id}`,
      limit: Math.max(1, Math.min(30, Number(settings.urlRateLimitPerMin) || 30)),
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, 'File scanner rate limit exceeded');
    }

    const contentType = req.headers.get('content-type') || '';
    let fileName = '';
    let fileSize = 0;
    let mimeType = 'application/octet-stream';
    let buffer: Buffer | undefined;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const uploaded = formData.get('file');
      if (uploaded && uploaded instanceof File) {
        fileName = uploaded.name;
        fileSize = uploaded.size;
        mimeType = uploaded.type || 'application/octet-stream';
        const policyCheck = await validateFilePolicy({ fileName, fileSize });
        if (!policyCheck.ok) {
          return NextResponse.json({ error: policyCheck.error }, { status: policyCheck.status });
        }
        const arrayBuf = await uploaded.arrayBuffer();
        buffer = Buffer.from(arrayBuf);
      } else {
        fileName = String(formData.get('name') || '');
        fileSize = Number(formData.get('size') || 0);
        mimeType = String(formData.get('type') || 'application/octet-stream');
      }
    } else {
      const body = await req.json();
      fileName = String(body?.name || '').trim();
      fileSize = Number(body?.size || 0);
      mimeType = String(body?.type || 'application/octet-stream');
    }

    if (!fileName) {
      return NextResponse.json({ error: 'No file provided for inspection.' }, { status: 400 });
    }

    const policyCheck = await validateFilePolicy({
      fileName,
      fileSize: Math.max(fileSize, buffer?.length ?? 0),
    });
    if (!policyCheck.ok) {
      return NextResponse.json({ error: policyCheck.error }, { status: policyCheck.status });
    }

    const scan = await withScannerTimeout(
      inspectFileServer({ fileName, fileSize, mimeType, buffer })
    );
    await dbAddScan(scan, user.id);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'FILE_SCAN_EXECUTED',
      target: fileName,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Score ${scan.riskScore}/100 | Entropy ${scan.technicalDetails?.fileEntropy}`,
    });

    return NextResponse.json({ scan });
  } catch (err) {
    if (err instanceof Error && err.name === 'ScannerTimeoutError') {
      return NextResponse.json({ error: err.message }, { status: 504 });
    }
    return NextResponse.json({ error: 'Static file inspection failed.' }, { status: 400 });
  }
}
