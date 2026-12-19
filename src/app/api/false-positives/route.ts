import { NextRequest, NextResponse } from 'next/server';
import {
  dbAddFalsePositive,
  dbAddAuditLog,
  dbListFalsePositives,
  dbGetScanWithOwner,
} from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { FalsePositiveReport } from '@/types';

export async function GET(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(undefined, req);
  if (errorResponse || !user) return errorResponse!;
  const items =
    user.role === 'user'
      ? await dbListFalsePositives(user.id)
      : await dbListFalsePositives();
  return NextResponse.json({ falsePositives: items });
}

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(undefined, req);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    if (!body?.scanId || !body?.target || !body?.userExplanation) {
      return NextResponse.json({ error: 'Scan ID, target, and explanation are required.' }, { status: 400 });
    }

    const scanId = String(body.scanId);
    const owner = await dbGetScanWithOwner(scanId);
    if (owner && user.role === 'user' && owner.userId && owner.userId !== user.id) {
      return NextResponse.json({ error: 'Cannot submit false-positive appeal for another user\'s scan.' }, { status: 403 });
    }

    const fp: FalsePositiveReport = {
      id: `fp-${Date.now()}`,
      scanId,
      target: String(body.target),
      category: body.category || 'url',
      originalClassification: body.originalClassification || 'high',
      userExplanation: String(body.userExplanation).trim(),
      submittedAt: new Date().toISOString(),
      submittedBy: user.email,
      userId: user.id,
      status: 'pending',
    };

    const created = await dbAddFalsePositive(fp, user.id);
    await dbAddAuditLog({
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
