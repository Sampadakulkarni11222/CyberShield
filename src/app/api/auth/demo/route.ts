import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/server/auth';
import { dbFindDemoUserByRole, dbUpdateUser, dbAddAuditLog } from '@/lib/server/db';
import { getClientIp, getSessionCookieOptions, toPublicUser } from '@/lib/server/requestAuth';
import { isDemoModeEnabled } from '@/lib/server/env';

export async function POST(req: NextRequest) {
  if (!isDemoModeEnabled()) {
    return NextResponse.json(
      { error: 'Passwordless demo mode is disabled in this environment.' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const role = body?.role;
    if (role !== 'user' && role !== 'analyst' && role !== 'admin') {
      return NextResponse.json({ error: 'Invalid demo role requested.' }, { status: 400 });
    }

    const user = await dbFindDemoUserByRole(role);
    if (!user) {
      return NextResponse.json({ error: 'Demo account not available.' }, { status: 404 });
    }

    const updated = (await dbUpdateUser(user.id, { lastActive: new Date().toISOString() })) || user;
    const token = await signSessionToken({
      sub: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      department: updated.department,
      twoFactorEnabled: updated.twoFactorEnabled,
    });

    await dbAddAuditLog({
      actor: updated.email,
      actorRole: updated.role,
      action: 'DEMO_ACCESS_LOGIN',
      target: 'Auth Gateway',
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Signed in via quick demo role (${role}).`,
    });

    const res = NextResponse.json({ user: toPublicUser(updated) });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
