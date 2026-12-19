import { NextRequest, NextResponse } from 'next/server';
import { dbAddBrowserEvent, dbListBrowserEvents, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { inspectUrlServer } from '@/lib/server/scanners';
import { BrowserProtectionEvent } from '@/types';

export async function GET() {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;
  const events =
    user.role === 'user'
      ? await dbListBrowserEvents(user.id)
      : await dbListBrowserEvents();
  return NextResponse.json({ browserEvents: events });
}

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const url = String(body?.url || '').trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json({ error: 'Valid URL is required.' }, { status: 400 });
    }

    const scan = await inspectUrlServer(url);
    const domain = scan.targetDisplay;
    const actionTaken: BrowserProtectionEvent['actionTaken'] =
      body?.actionTaken === 'bypassed' || body?.actionTaken === 'returned_to_safety'
        ? body.actionTaken
        : 'warned';

    const event: BrowserProtectionEvent = {
      id: `evt-bp-${Date.now()}`,
      url,
      domain,
      riskLevel: scan.riskLevel,
      timestamp: new Date().toISOString(),
      reason: scan.verdictTitle,
      actionTaken,
    };

    const saved = await dbAddBrowserEvent(event, user.id);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'BROWSER_INTERCEPT_EVENT',
      target: domain,
      status: actionTaken === 'bypassed' ? 'warning' : 'success',
      ipAddress: getClientIp(req),
      details: `Action: ${actionTaken} | Score ${scan.riskScore}/100`,
    });

    return NextResponse.json({ event: saved, scan }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to log browser intercept event.' }, { status: 400 });
  }
}
