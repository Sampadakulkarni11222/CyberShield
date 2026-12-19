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

export async function getRequestSession(): Promise<{
  session: SessionPayload;
  user: StoredUser;
} | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = dbFindUserById(session.sub);
  if (!user || user.status === 'suspended') return null;

  return { session, user };
}

export async function requireApiAuth(allowedRoles?: UserRole[]): Promise<{
  errorResponse?: NextResponse;
  user?: StoredUser;
}> {
  const auth = await getRequestSession();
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
  };
}
