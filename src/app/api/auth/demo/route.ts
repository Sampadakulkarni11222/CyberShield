import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/server/auth';
import { dbFindDemoUserByRole, dbUpdateUser, dbAddAuditLog } from '@/lib/server/db';
import { getClientIp, toPublicUser } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const role = body?.role;
    if (role !== 'user' && role !== 'analyst' && role !== 'admin') {
      return NextResponse.json({ error: 'Invalid demo role requested.' }, { status: 400 });
    }

    const user = dbFindDemoUserByRole(role);
    if (!user) {
      return NextResponse.json({ error: 'Demo account not available.' }, { status: 404 });
    }

    const updated = dbUpdateUser(user.id, { lastActive: new Date().toISOString() }) || user;
    const token = await signSessionToken({
      sub: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      department: updated.department,
      twoFactorEnabled: updated.twoFactorEnabled,
    });

    dbAddAuditLog({
      actor: updated.email,
      actorRole: updated.role,
      action: 'DEMO_ACCESS_LOGIN',
      target: 'Auth Gateway',
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Signed in via quick demo role (${role}).`,
    });

    const res = NextResponse.json({ user: toPublicUser(updated) });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === 'production',
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
