import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/server/auth';
import { hashPassword } from '@/lib/server/password';
import { dbFindUserByEmail, dbCreateUser, dbAddAuditLog } from '@/lib/server/db';
import { getClientIp, toPublicUser } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!name || !email || password.length < 8) {
      return NextResponse.json(
        { error: 'Full name, valid email, and password (min 8 chars) are required.' },
        { status: 400 }
      );
    }

    const existing = dbFindUserByEmail(email);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const created = dbCreateUser({ name, email, passwordHash });

    const token = await signSessionToken({
      sub: created.id,
      email: created.email,
      name: created.name,
      role: created.role,
      department: created.department,
      twoFactorEnabled: created.twoFactorEnabled,
    });

    dbAddAuditLog({
      actor: created.email,
      actorRole: created.role,
      action: 'USER_REGISTERED',
      target: created.id,
      status: 'success',
      ipAddress: getClientIp(req),
      details: 'New account registered with standard User role.',
    });

    const res = NextResponse.json({ user: toPublicUser(created) }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === 'production',
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Registration failed.' }, { status: 400 });
  }
}
