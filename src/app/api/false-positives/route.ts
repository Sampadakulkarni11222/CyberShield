import { NextRequest, NextResponse } from 'next/server';
import { dbAddFalsePositive, dbAddAuditLog, dbListFalsePositives } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { FalsePositiveReport } from '@/types';

export async function GET() {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;
  return NextResponse.json({ falsePositives: dbListFalsePositives() });
}

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    if (!body?.scanId || !body?.target || !body?.userExplanation) {
      return NextResponse.json({ error: 'Scan ID, target, and explanation are required.' }, { status: 400 });
    }

    const fp: FalsePositiveReport = {
      id: `fp-${Date.now()}`,
      scanId: String(body.scanId),
      target: String(body.target),
      category: body.category || 'url',
      originalClassification: body.originalClassification || 'high',
      userExplanation: String(body.userExplanation).trim(),
      submittedAt: new Date().toISOString(),
      submittedBy: user.email,
      status: 'pending',
    };

    const created = dbAddFalsePositive(fp);
    dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'FALSE_POSITIVE_SUBMITTED',
      target: fp.scanId,
      status: 'success',
      ipAddress: getClientIp(req),
      details: fp.target,
    });

    return NextResponse.json({ falsePositive: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to submit appeal.' }, { status: 400 });
  }
}
