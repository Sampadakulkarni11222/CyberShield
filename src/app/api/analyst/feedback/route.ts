import { NextRequest, NextResponse } from 'next/server';
import { dbListFeedback, dbAddFeedback, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { FeedbackItem } from '@/types';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiAuth(['analyst', 'admin'], req);
  if (errorResponse) return errorResponse;
  return NextResponse.json({ feedback: await dbListFeedback() });
}

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(undefined, req);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const item: FeedbackItem = {
      id: `fb-${Date.now()}`,
      user: user.email,
      date: new Date().toISOString().slice(0, 10),
      category: String(body?.category || 'url'),
      message: String(body?.message || '').trim(),
      rating: Math.max(1, Math.min(5, Number(body?.rating) || 5)),
      status: 'pending',
    };
    if (!item.message) {
      return NextResponse.json({ error: 'Feedback message is required.' }, { status: 400 });
    }
    const created = await dbAddFeedback(item, user.id);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'USER_FEEDBACK_SUBMITTED',
      target: created.id,
      status: 'success',
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ feedback: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to submit feedback.' }, { status: 400 });
  }
}
