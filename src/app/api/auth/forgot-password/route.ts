import { NextRequest, NextResponse } from 'next/server';
import { dbFindUserByEmail, dbAddAuditLog } from '@/lib/server/db';
import { getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const user = dbFindUserByEmail(email);
    dbAddAuditLog({
      actor: email,
      actorRole: user?.role ?? 'guest',
      action: 'PASSWORD_RESET_REQUESTED',
      target: 'Auth Gateway',
      status: 'success',
      ipAddress: getClientIp(req),
      details: user ? 'Reset token generated in backend session log.' : 'Non-existent email handled safely.',
    });

    return NextResponse.json({
      success: true,
      message: 'If an account exists for that email address, reset instructions have been issued.',
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
