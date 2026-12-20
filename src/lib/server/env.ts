import crypto from 'node:crypto';

declare global {
  // eslint-disable-next-line no-var
  var __cybershieldDevJwtFallback: string | undefined;
}

export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function isDemoModeEnabled(): boolean {
  // Passwordless demo login is strictly disabled in production environments.
  if (isProductionEnv()) {
    return false;
  }
  return process.env.ENABLE_DEMO_MODE === 'true';
}

export function getJwtSecret(): string {
  const secret = process.env.CYBERSHIELD_JWT_SECRET?.trim();
  if (secret) {
    if (isProductionEnv() && secret.length < 32) {
      throw new Error(
        'CYBERSHIELD_JWT_SECRET must be at least 32 characters in production.'
      );
    }
    return secret;
  }

  if (isProductionEnv()) {
    throw new Error(
      'Missing required environment variable: CYBERSHIELD_JWT_SECRET must be set in production.'
    );
  }

  if (!globalThis.__cybershieldDevJwtFallback) {
    globalThis.__cybershieldDevJwtFallback = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__cybershieldDevJwtFallback;
}

export function getDatabaseUrl(): string {
  const url =
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    '';
  if (!url) {
    throw new Error(
      'Missing required environment variable: DATABASE_URL (PostgreSQL connection string).'
    );
  }
  return url;
}

export function getAppBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL?.trim()) {
    return process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/+$/, '');
  }
  if (process.env.VERCEL_URL?.trim()) {
    return `https://${process.env.VERCEL_URL.trim().replace(/\/+$/, '')}`;
  }
  return 'http://localhost:3000';
}

export interface EnvValidationResult {
  valid: boolean;
  missingRequired: string[];
  warnings: string[];
  configuredIntegrations: {
    database: boolean;
    jwtSecret: boolean;
    emailProvider: 'resend' | 'smtp' | 'none';
    virusTotal: boolean;
    abuseIpDb: boolean;
    googleSafeBrowsing: boolean;
    alienVaultOtx: boolean;
    upstashRedis: boolean;
    aiChat: boolean;
  };
}

export function validateEnvironment(): EnvValidationResult {
  const missingRequired: string[] = [];
  const warnings: string[] = [];

  const hasDb = Boolean(process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim());
  const jwt = process.env.CYBERSHIELD_JWT_SECRET?.trim() || '';

  if (!hasDb) {
    missingRequired.push('DATABASE_URL');
  }
  if (!jwt) {
    if (isProductionEnv()) {
      missingRequired.push('CYBERSHIELD_JWT_SECRET');
    } else {
      warnings.push('CYBERSHIELD_JWT_SECRET is not set; using ephemeral development key.');
    }
  } else if (jwt.length < 32) {
    if (isProductionEnv()) {
      missingRequired.push('CYBERSHIELD_JWT_SECRET (minimum 32 characters required)');
    } else {
      warnings.push('CYBERSHIELD_JWT_SECRET is shorter than 32 characters.');
    }
  }

  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasSmtp = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );

  if (!hasResend && !hasSmtp) {
    warnings.push('No email provider configured (RESEND_API_KEY or SMTP_*); password reset emails will not be delivered.');
  }

  return {
    valid: missingRequired.length === 0,
    missingRequired,
    warnings,
    configuredIntegrations: {
      database: hasDb,
      jwtSecret: Boolean(jwt),
      emailProvider: hasResend ? 'resend' : hasSmtp ? 'smtp' : 'none',
      virusTotal: Boolean(process.env.VIRUSTOTAL_API_KEY?.trim()),
      abuseIpDb: Boolean(process.env.ABUSEIPDB_API_KEY?.trim()),
      googleSafeBrowsing: Boolean(process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim()),
      alienVaultOtx: Boolean(process.env.ALIENVAULT_OTX_API_KEY?.trim()),
      upstashRedis: Boolean(
        process.env.UPSTASH_REDIS_REST_URL?.trim() &&
          process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
      ),
      aiChat: Boolean(
        process.env.GEMINI_API_KEY?.trim() ||
          process.env.GROQ_API_KEY?.trim() ||
          process.env.OPENAI_API_KEY?.trim() ||
          process.env.OPENROUTER_API_KEY?.trim() ||
          process.env.ANTHROPIC_API_KEY?.trim() ||
          (process.env.CUSTOM_AI_BASE_URL?.trim() && process.env.CUSTOM_AI_API_KEY?.trim())
      ),
    },
  };
}
