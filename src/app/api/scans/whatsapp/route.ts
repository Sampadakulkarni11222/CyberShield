import { NextRequest, NextResponse } from 'next/server';
import { inspectWhatsappServer } from '@/lib/server/scanners';
import { dbAddScan, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const mode = body?.mode === 'link' ? 'link' : 'message';
    const content = String(body?.content || '').trim();
    if (!content) {
      return NextResponse.json({ error: 'Message text or link is required.' }, { status: 400 });
    }

    const scan = await inspectWhatsappServer({ mode, content });
    dbAddScan(scan, user.id);
    dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'WHATSAPP_SCAN_EXECUTED',
      target: scan.targetDisplay,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Score ${scan.riskScore}/100 (${scan.riskLevel})`,
    });

    return NextResponse.json({ scan });
  } catch {
    return NextResponse.json({ error: 'WhatsApp inspection failed.' }, { status: 400 });
  }
}
