import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/server/auth';
import { verifyPassword } from '@/lib/server/password';
import { dbFindUserByEmail, dbUpdateUser, dbAddAuditLog } from '@/lib/server/db';
import { getClientIp, toPublicUser } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || '').trim();
    const password = String(body?.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const user = dbFindUserByEmail(email);
    if (!user) {
      dbAddAuditLog({
        actor: email,
        actorRole: 'guest',
        action: 'LOGIN_FAILED',
        target: 'Auth Gateway',
        status: 'failure',
        ipAddress: getClientIp(req),
        details: 'Account not found.',
      });
      return NextResponse.json({ error: 'No account found with that email address.' }, { status: 401 });
    }

    if (user.status === 'suspended') {
      return NextResponse.json({ error: 'This account is suspended. Contact an administrator.' }, { status: 403 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      dbAddAuditLog({
        actor: user.email,
        actorRole: user.role,
        action: 'LOGIN_FAILED',
        target: 'Auth Gateway',
        status: 'failure',
        ipAddress: getClientIp(req),
        details: 'Invalid password attempt.',
      });
      return NextResponse.json({ error: 'Incorrect password. For seeded demo accounts use: Demo@1234' }, { status: 401 });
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
      action: 'USER_LOGIN',
      target: 'Auth Gateway',
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Authenticated via password (${updated.role}).`,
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
    return NextResponse.json({ error: 'Invalid login payload.' }, { status: 400 });
  }
}
