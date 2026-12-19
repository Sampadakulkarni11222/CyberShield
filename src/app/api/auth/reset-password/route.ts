import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { dbConsumePasswordResetToken, dbAddAuditLog } from '@/lib/server/db';
import { hashPassword } from '@/lib/server/password';
import { getClientIp } from '@/lib/server/requestAuth';
import { enforceRateLimit, rateLimitExceededResponse } from '@/lib/server/rateLimit';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = await enforceRateLimit({
      key: `auth:reset:${ip}`,
      limit: 10,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, 'Too many password reset attempts');
    }

    const body = await req.json();
    const token = String(body?.token || '').trim();
    const newPassword = String(body?.newPassword || '');

    if (!token || token.length < 16) {
      return NextResponse.json({ error: 'A valid reset token is required.' }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const passwordHash = await hashPassword(newPassword);

    const result = await dbConsumePasswordResetToken({
      tokenHash,
      newPasswordHash: passwordHash,
    });

    if (!result.ok) {
      await dbAddAuditLog({
        actor: 'anonymous',
        actorRole: 'guest',
        action: 'PASSWORD_RESET_FAILED',
        target: 'Auth Gateway',
        status: 'failure',
        ipAddress: ip,
        details: `Token rejected (${result.reason}).`,
      });
      const msg =
        result.reason === 'expired'
          ? 'This password reset link has expired. Please request a new one.'
          : result.reason === 'used'
          ? 'This password reset link has already been used.'
          : 'Invalid password reset token.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    await dbAddAuditLog({
      actor: result.email || result.userId,
      actorRole: 'user',
      action: 'PASSWORD_RESET_COMPLETED',
      target: result.userId,
      status: 'success',
      ipAddress: ip,
      details: 'Password updated using single-use reset token.',
    });

    return NextResponse.json({
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to process password reset.' }, { status: 400 });
  }
}
