import { NextRequest, NextResponse } from 'next/server';
import { inspectEmailServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const sender = String(body?.sender || '').trim();
    const subject = String(body?.subject || '').trim();
    const emailBody = String(body?.body || '').trim();
    const rawEml = body?.rawEml ? String(body.rawEml) : undefined;

    if (!sender || !subject || !emailBody) {
      return NextResponse.json({ error: 'Sender, subject, and email body are required.' }, { status: 400 });
    }

    const scan = await inspectEmailServer({ sender, subject, body: emailBody, rawEml });
    dbAddScan(scan, user.id);
    dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'EMAIL_SCAN_EXECUTED',
      target: scan.targetDisplay,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Score ${scan.riskScore}/100 (${scan.riskLevel})`,
    });

    return NextResponse.json({ scan });
  } catch {
    return NextResponse.json({ error: 'Email inspection failed.' }, { status: 400 });
  }
}
