import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { dbFindUserByEmail, dbCreatePasswordResetToken, dbAddAuditLog } from '@/lib/server/db';
import { getClientIp } from '@/lib/server/requestAuth';
import { enforceRateLimit, rateLimitExceededResponse } from '@/lib/server/rateLimit';
import { sendPasswordResetEmail } from '@/lib/server/email';
import { getAppBaseUrl } from '@/lib/server/env';

const RESET_TTL_MINUTES = 30;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = await enforceRateLimit({
      key: `auth:forgot:${ip}`,
      limit: 5,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, 'Too many password reset requests');
    }

    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const user = await dbFindUserByEmail(email);
    let deliveryInfo: { sent: boolean; provider: string } | undefined;

    if (user && user.status !== 'suspended') {
      const rawToken = crypto.randomBytes(32).toString('base64url');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60_000).toISOString();

      await dbCreatePasswordResetToken({
        userId: user.id,
        tokenHash,
        expiresAt,
      });

      const resetUrl = `${getAppBaseUrl()}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
      const emailResult = await sendPasswordResetEmail({
        to: user.email,
        recipientName: user.name,
        resetUrl,
        expiresMinutes: RESET_TTL_MINUTES,
      });
      deliveryInfo = { sent: emailResult.sent, provider: emailResult.provider };

      await dbAddAuditLog({
        actor: user.email,
        actorRole: user.role,
        action: 'PASSWORD_RESET_REQUESTED',
        target: 'Auth Gateway',
        status: emailResult.sent ? 'success' : 'warning',
        ipAddress: ip,
        details: `Single-use token generated (expires in ${RESET_TTL_MINUTES}m). Delivery provider: ${emailResult.provider}, sent=${emailResult.sent}.`,
      });
    } else {
      await dbAddAuditLog({
        actor: email,
        actorRole: 'guest',
        action: 'PASSWORD_RESET_REQUESTED',
        target: 'Auth Gateway',
        status: 'success',
        ipAddress: ip,
        details: 'Non-existent or suspended email handled safely.',
      });
    }

    return NextResponse.json({
      success: true,
      emailConfigured: deliveryInfo ? deliveryInfo.provider !== 'none' : undefined,
      message:
        'If an active account exists for that email address, a single-use password reset link valid for 30 minutes has been issued.',
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
