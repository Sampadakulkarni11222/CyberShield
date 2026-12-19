import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/server/auth';
import { hashPassword, verifyPassword } from '@/lib/server/password';
import { dbUpdateUser, dbAddAuditLog } from '@/lib/server/db';
import { getRequestSession, requireApiAuth, toPublicUser, getClientIp } from '@/lib/server/requestAuth';

export async function GET() {
  const auth = await getRequestSession();
  if (!auth) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({ user: toPublicUser(auth.user) });
}

export async function PATCH(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();

    // Password change flow
    if (body?.newPassword !== undefined) {
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (!currentPassword || newPassword.length < 8) {
        return NextResponse.json({ error: 'Current password and new password (min 8 chars) are required.' }, { status: 400 });
      }
      const valid = await verifyPassword(currentPassword, user.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
      }
      const passwordHash = await hashPassword(newPassword);
      dbUpdateUser(user.id, { passwordHash, lastActive: new Date().toISOString() });
      dbAddAuditLog({
        actor: user.email,
        actorRole: user.role,
        action: 'PASSWORD_UPDATED',
        target: user.id,
        status: 'success',
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ success: true, message: 'Password updated successfully.' });
    }

    // Profile name / department / 2FA update flow
    const name = body?.name !== undefined ? String(body.name).trim() : user.name;
    const department = body?.department !== undefined ? String(body.department).trim() : user.department;
    const twoFactorEnabled =
      body?.twoFactorEnabled !== undefined ? Boolean(body.twoFactorEnabled) : user.twoFactorEnabled;

    const updated = dbUpdateUser(user.id, {
      name: name || user.name,
      department,
      twoFactorEnabled,
      lastActive: new Date().toISOString(),
    })!;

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
      action: 'PROFILE_UPDATED',
      target: updated.id,
      status: 'success',
      ipAddress: getClientIp(req),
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
    return NextResponse.json({ error: 'Failed to update profile.' }, { status: 400 });
  }
}
