import { UserRole } from '@/types';

export const SESSION_COOKIE_NAME = 'cs_session';

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string;
  twoFactorEnabled: boolean;
}

interface InternalJwtClaims extends SessionPayload {
  iat: number;
  exp: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __cybershieldEdgeJwtFallback: string | undefined;
}

function getSecretString(): string {
  const secret = process.env.CYBERSHIELD_JWT_SECRET?.trim();
  if (secret) {
    if (process.env.NODE_ENV === 'production' && secret.length < 32) {
      throw new Error(
        'CYBERSHIELD_JWT_SECRET must be at least 32 characters in production.'
      );
    }
    return secret;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Missing required environment variable: CYBERSHIELD_JWT_SECRET must be set in production.'
    );
  }

  if (!globalThis.__cybershieldEdgeJwtFallback) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    globalThis.__cybershieldEdgeJwtFallback = Array.from(bytes, (b) =>
      b.toString(16).padStart(2, '0')
    ).join('');
  }
  return globalThis.__cybershieldEdgeJwtFallback;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(): Promise<CryptoKey> {
  const secretBytes = new TextEncoder().encode(getSecretString());
  return crypto.subtle.importKey(
    'raw',
    secretBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const claims: InternalJwtClaims = {
    ...payload,
    iat: now,
    exp: now + 60 * 60 * 24 * 7,
  };

  const headerPart = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadPart = toBase64Url(new TextEncoder().encode(JSON.stringify(claims)));
  const signingInput = `${headerPart}.${payloadPart}`;

  const key = await importHmacKey();
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
  const sigPart = toBase64Url(new Uint8Array(signature));

  return `${signingInput}.${sigPart}`;
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerPart, payloadPart, sigPart] = parts;
    const signingInput = `${headerPart}.${payloadPart}`;

    const key = await importHmacKey();
    const sigBytes = fromBase64Url(sigPart);
    const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
    new Uint8Array(sigBuffer).set(sigBytes);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBuffer,
      new TextEncoder().encode(signingInput)
    );
    if (!ok) return null;

    const json = new TextDecoder().decode(fromBase64Url(payloadPart));
    const claims = JSON.parse(json) as Partial<InternalJwtClaims>;
    const now = Math.floor(Date.now() / 1000);

    if (!claims.sub || !claims.email || !claims.role) return null;
    if (claims.exp && claims.exp < now) return null;

    return {
      sub: String(claims.sub),
      email: String(claims.email),
      name: String(claims.name || 'CyberShield User'),
      role: claims.role as UserRole,
      department: claims.department ? String(claims.department) : undefined,
      twoFactorEnabled: Boolean(claims.twoFactorEnabled),
    };
  } catch {
    return null;
  }
}
