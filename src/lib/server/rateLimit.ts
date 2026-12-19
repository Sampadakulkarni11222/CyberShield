import { NextResponse } from 'next/server';
import { getPool } from '@/lib/server/pgPool';
import { ensureDbReady } from '@/lib/server/db';
import { logger } from '@/lib/server/logger';

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: string;
  backend: 'upstash-redis' | 'postgresql';
}

async function tryUpstashRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  try {
    const scopedKey = `cs:rl:${key}`;
    const pipelineRes = await fetch(`${url.replace(/\/+$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', scopedKey],
        ['TTL', scopedKey],
      ]),
    });

    if (!pipelineRes.ok) {
      throw new Error(`Upstash HTTP ${pipelineRes.status}`);
    }
    const items = (await pipelineRes.json()) as { result?: number }[];
    const count = Number(items[0]?.result ?? 1);
    let ttl = Number(items[1]?.result ?? -1);

    if (ttl < 0) {
      await fetch(`${url.replace(/\/+$/, '')}/expire/${encodeURIComponent(scopedKey)}/${windowSeconds}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      ttl = windowSeconds;
    }

    const retryAfterSeconds = Math.max(1, ttl);
    return {
      allowed: count <= limit,
      count,
      limit,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds,
      resetAt: new Date(Date.now() + retryAfterSeconds * 1000).toISOString(),
      backend: 'upstash-redis',
    };
  } catch (err) {
    logger.warn('upstash_ratelimit_fallback', {
      reason: err instanceof Error ? err.message : 'unknown',
    });
    return null;
  }
}

export async function enforceRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const limit = Math.max(1, Math.floor(params.limit));
  const windowSeconds = Math.max(1, Math.floor(params.windowSeconds));

  const redisResult = await tryUpstashRateLimit(params.key, limit, windowSeconds);
  if (redisResult) {
    return redisResult;
  }

  await ensureDbReady();
  const pool = getPool();

  const res = await pool.query<{ count: number; window_start: unknown }>(
    `INSERT INTO rate_limits (key, count, window_start)
     VALUES ($1, 1, NOW())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE
         WHEN rate_limits.window_start <= NOW() - ($2 * INTERVAL '1 second') THEN 1
         ELSE rate_limits.count + 1
       END,
       window_start = CASE
         WHEN rate_limits.window_start <= NOW() - ($2 * INTERVAL '1 second') THEN NOW()
         ELSE rate_limits.window_start
       END
     RETURNING count, window_start`,
    [params.key, windowSeconds]
  );

  const row = res.rows[0];
  const count = Number(row?.count ?? 1);
  const windowStartMs =
    row?.window_start instanceof Date
      ? row.window_start.getTime()
      : Date.parse(String(row?.window_start || new Date().toISOString()));
  const resetMs = windowStartMs + windowSeconds * 1000;
  const retryAfterSeconds = Math.max(1, Math.ceil((resetMs - Date.now()) / 1000));

  return {
    allowed: count <= limit,
    count,
    limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds,
    resetAt: new Date(resetMs).toISOString(),
    backend: 'postgresql',
  };
}

export function rateLimitExceededResponse(result: RateLimitResult, label = 'Rate limit exceeded'): NextResponse {
  return NextResponse.json(
    {
      error: `${label}. Please retry in ${result.retryAfterSeconds} seconds.`,
      retryAfterSeconds: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(result.retryAfterSeconds),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
        'X-RateLimit-Reset': result.resetAt,
      },
    }
  );
}
