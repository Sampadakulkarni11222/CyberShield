import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken, SessionPayload } from '@/lib/server/auth';
import { dbFindUserById, StoredUser } from '@/lib/server/db';
import { UserRole } from '@/types';

export function getClientIp(req?: NextRequest): string {
  if (!req) return '127.0.0.1';
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || '127.0.0.1';
}

export async function getRequestSession(req?: NextRequest): Promise<{
  session: SessionPayload;
  user: StoredUser;
} | null> {
  let token = req?.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token && req) {
    const rawCookie = req.headers.get('cookie') || '';
    const match = rawCookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
    if (match?.[1]) token = decodeURIComponent(match[1]);
  }
  if (!token) {
    try {
      const cookieStore = cookies();
      token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    } catch {
      return null;
    }
  }
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await dbFindUserById(session.sub);
  if (!user || user.status === 'suspended') return null;

  return { session, user };
}

export async function requireApiAuth(
  allowedRoles?: UserRole[],
  req?: NextRequest
): Promise<{
  errorResponse?: NextResponse;
  user?: StoredUser;
}> {
  const auth = await getRequestSession(req);
  if (!auth) {
    return {
      errorResponse: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(auth.user.role)) {
    return {
      errorResponse: NextResponse.json({ error: 'Insufficient permissions for this action.' }, { status: 403 }),
    };
  }
  return { user: auth.user };
}

export function isSecureRequest(req?: NextRequest): boolean {
  if (process.env.NODE_ENV !== 'production') return false;
  if (process.env.VERCEL === '1' || process.env.VERCEL_ENV === 'production') return true;
  if (!req) return true;
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  return req.nextUrl.protocol === 'https:';
}

export function getSessionCookieOptions(req?: NextRequest, maxAgeSeconds = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
    secure: isSecureRequest(req),
  };
}

export function toPublicUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    department: u.department,
    twoFactorEnabled: u.twoFactorEnabled,
    status: u.status,
    scansCount: u.scansCount,
    preferences: u.preferences ?? {
      plainEnglishMode: true,
      autoWarnHighRisk: true,
      emailAlerts: true,
    },
  };
}
