import { NextRequest, NextResponse } from 'next/server';
import { inspectFileServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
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

    const scan = inspectFileServer({ fileName, fileSize, mimeType, buffer });
    dbAddScan(scan, user.id);
    dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'FILE_SCAN_EXECUTED',
      target: fileName,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Score ${scan.riskScore}/100 | Entropy ${scan.technicalDetails?.fileEntropy}`,
    });

    return NextResponse.json({ scan });
  } catch {
    return NextResponse.json({ error: 'Static file inspection failed.' }, { status: 400 });
  }
}
