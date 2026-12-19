import nodemailer from 'nodemailer';
import { logger } from '@/lib/server/logger';

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'smtp' | 'none';
  error?: string;
}

export async function sendPasswordResetEmail(params: {
  to: string;
  recipientName: string;
  resetUrl: string;
  expiresMinutes: number;
}): Promise<EmailSendResult> {
  const fromAddress =
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    'CyberShield Security <no-reply@cybershield.local>';

  const subject = 'CyberShield Password Reset Request';
  const textBody = [
    `Hello ${params.recipientName},`,
    '',
    'A password reset was requested for your CyberShield account.',
    `Use this single-use link within ${params.expiresMinutes} minutes to set a new password:`,
    params.resetUrl,
    '',
    'If you did not request this reset, you can safely ignore this email.',
  ].join('\n');

  const htmlBody = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#09111a;color:#e6f1ff;border-radius:12px;border:1px solid #1d354d;">
      <h2 style="margin:0 0 12px;color:#2dd4bf;">CyberShield Password Reset</h2>
      <p style="font-size:14px;line-height:1.6;">Hello ${params.recipientName},</p>
      <p style="font-size:14px;line-height:1.6;">A password reset was requested for your CyberShield account. Click the button below within <strong>${params.expiresMinutes} minutes</strong>. This link can only be used once.</p>
      <p style="margin:24px 0;">
        <a href="${params.resetUrl}" style="display:inline-block;padding:12px 20px;background:#14b8a6;color:#041014;text-decoration:none;font-weight:700;border-radius:8px;">Reset Password</a>
      </p>
      <p style="font-size:12px;color:#94a3b8;word-break:break-all;">Or copy this link: ${params.resetUrl}</p>
      <p style="font-size:12px;color:#64748b;margin-top:20px;">If you did not request this reset, ignore this message.</p>
    </div>
  `;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        logger.error('resend_email_failed', new Error(body), { status: res.status });
        return { sent: false, provider: 'resend', error: `Resend API error (${res.status})` };
      }
      logger.info('password_reset_email_sent', { provider: 'resend', to: params.to });
      return { sent: true, provider: 'resend' };
    } catch (err) {
      logger.error('resend_email_exception', err);
      return {
        sent: false,
        provider: 'resend',
        error: err instanceof Error ? err.message : 'Resend delivery failed',
      };
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: port === 465 || process.env.SMTP_SECURE === 'true',
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: fromAddress,
        to: params.to,
        subject,
        text: textBody,
        html: htmlBody,
      });
      logger.info('password_reset_email_sent', { provider: 'smtp', to: params.to });
      return { sent: true, provider: 'smtp' };
    } catch (err) {
      logger.error('smtp_email_exception', err);
      return {
        sent: false,
        provider: 'smtp',
        error: err instanceof Error ? err.message : 'SMTP delivery failed',
      };
    }
  }

  logger.warn('password_reset_email_unconfigured', {
    to: params.to,
    note: 'Configure RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS to deliver reset emails.',
  });
  return {
    sent: false,
    provider: 'none',
    error: 'No email transport configured (RESEND_API_KEY or SMTP settings missing).',
  };
}
