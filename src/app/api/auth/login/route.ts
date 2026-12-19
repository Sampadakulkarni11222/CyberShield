import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/server/auth';
import { verifyPassword } from '@/lib/server/password';
import { dbFindUserByEmail, dbUpdateUser, dbAddAuditLog } from '@/lib/server/db';
import { getClientIp, getSessionCookieOptions, toPublicUser } from '@/lib/server/requestAuth';
import { enforceRateLimit, rateLimitExceededResponse } from '@/lib/server/rateLimit';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const rl = await enforceRateLimit({
      key: `auth:login:${ip}:${email}`,
      limit: 15,
      windowSeconds: 300,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, 'Too many sign-in attempts');
    }

    const user = await dbFindUserByEmail(email);
    if (!user) {
      await dbAddAuditLog({
        actor: email,
        actorRole: 'guest',
        action: 'LOGIN_FAILED',
        target: 'Auth Gateway',
        status: 'failure',
        ipAddress: getClientIp(req),
        details: 'Account not found.',
      });
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    if (user.status === 'suspended') {
      return NextResponse.json({ error: 'This account is suspended. Contact an administrator.' }, { status: 403 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await dbAddAuditLog({
        actor: user.email,
        actorRole: user.role,
        action: 'LOGIN_FAILED',
        target: 'Auth Gateway',
        status: 'failure',
        ipAddress: getClientIp(req),
        details: 'Invalid password attempt.',
      });
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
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
      action: 'USER_LOGIN',
      target: 'Auth Gateway',
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Authenticated via password (${updated.role}).`,
    });

    const res = NextResponse.json({ user: toPublicUser(updated) });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid login payload.' }, { status: 400 });
  }
}
