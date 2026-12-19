#!/usr/bin/env node
import { register } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

register(pathToFileURL(path.resolve(process.cwd(), 'scripts/ts-loader.mjs')).href);

const assert = (await import('node:assert/strict')).default;
const { NextRequest } = await import('next/server');
const health = await import('@/app/api/health/route');
const login = await import('@/app/api/auth/login/route');
const state = await import('@/app/api/state/route');
const { getPool } = await import('@/lib/server/pgPool');

try {
  const hRes = await health.GET();
  const hJson = await hRes.json();
  console.log('LIVE_HEALTH:', hRes.status, JSON.stringify(hJson));
  assert.equal(hRes.status, 200);
  assert.equal(hJson.database.ok, true);

  const lReq = new NextRequest('https://cybershield.vercel.app/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-proto': 'https' },
    body: JSON.stringify({ email: 'admin@cybershield.demo', password: 'Demo@1234' }),
  });
  const lRes = await login.POST(lReq);
  const lJson = await lRes.json();
  console.log('LIVE_ADMIN_LOGIN:', lRes.status, lJson.user?.email, lJson.user?.role);
  assert.equal(lRes.status, 200);

  const cookieMatch = (lRes.headers.get('set-cookie') || '').match(/cs_session=[^;]+/);
  assert.ok(cookieMatch);
  const sReq = new NextRequest('https://cybershield.vercel.app/api/state', {
    headers: { cookie: cookieMatch[0] },
  });
  const sRes = await state.GET(sReq);
  const sJson = await sRes.json();
  console.log('LIVE_STATE_COUNTS:', {
    users: sJson.users?.length,
    scans: sJson.scans?.length,
    incidents: sJson.incidents?.length,
    threatIntel: sJson.threatIntel?.length,
  });
  assert.equal(sRes.status, 200);
  assert.ok(sJson.users.length >= 7);
} finally {
  await getPool().end?.();
}
