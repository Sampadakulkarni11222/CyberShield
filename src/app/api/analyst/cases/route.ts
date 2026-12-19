import { NextRequest, NextResponse } from 'next/server';
import { dbAddCase, dbListCases, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { AnalystCase } from '@/types';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiAuth(['analyst', 'admin'], req);
  if (errorResponse) return errorResponse;
  return NextResponse.json({ cases: await dbListCases() });
}

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(['analyst', 'admin'], req);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const title = String(body?.title || '').trim();
    if (!title) {
      return NextResponse.json({ error: 'Case title is required.' }, { status: 400 });
    }
    const now = new Date().toISOString();
    const newCase: AnalystCase = {
      id: `CASE-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
      title,
      priority: body?.priority || 'high',
      status: 'open',
      assignedTo: user.name,
      relatedScanIds: Array.isArray(body?.relatedScanIds) ? body.relatedScanIds : [],
      findingsSummary: String(body?.findingsSummary || 'Opened by SOC analyst for correlated investigation.').trim(),
      createdAt: now,
      updatedAt: now,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          timestamp: now,
          author: user.name,
          action: 'Case Created',
          details: 'Created via SOC Case Management Console.',
        },
      ],
    };

    const created = await dbAddCase(newCase);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'SOC_CASE_CREATED',
      target: created.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: created.title,
    });
    return NextResponse.json({ case: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create case.' }, { status: 400 });
  }
}
