import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/lib/server/auth';
import { dbAddAuditLog } from '@/lib/server/db';
import { getRequestSession, getClientIp, getSessionCookieOptions } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  const auth = await getRequestSession();
  if (auth) {
    await dbAddAuditLog({
      actor: auth.user.email,
      actorRole: auth.user.role,
      action: 'USER_LOGOUT',
      target: 'Auth Gateway',
      status: 'success',
      ipAddress: getClientIp(req),
    });
  }

  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE_NAME, '', getSessionCookieOptions(req, 0));
  return res;
}
