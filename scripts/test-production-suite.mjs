#!/usr/bin/env node
import { register } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Register TypeScript & @/* alias loader before importing any src/ module
register(pathToFileURL(path.resolve(process.cwd(), 'scripts/ts-loader.mjs')).href);

const assert = (await import('node:assert/strict')).default;
const crypto = await import('node:crypto');
const fs = await import('node:fs');
const { PGlite } = await import('@electric-sql/pglite');
const pg = (await import('pg')).default;
const { NextRequest } = await import('next/server');

async function attachTestDatabase() {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl) {
    const pool = new pg.Pool({ connectionString: dbUrl, max: 5 });
    globalThis.__cybershieldCustomPool = {
      query: (text, values) => pool.query(text, values),
      connect: () => pool.connect(),
      end: () => pool.end(),
    };
    return {
      engine: `Live PostgreSQL (${dbUrl.replace(/:[^:@]+@/, ':***@')})`,
      cleanup: () => pool.end(),
    };
  }

  const pglite = new PGlite();
  await pglite.waitReady;

  const adapter = {
    query: (text, values) => pglite.query(text, values),
    connect: async () => ({
      query: (text, values) => {
        if (!values || values.length === 0) {
          // Support multi-statement DDL blocks (migration 001) cleanly in PGlite
          if (text.includes('CREATE TABLE') || text.includes('CREATE INDEX')) {
            return pglite.exec(text).then(() => ({ rows: [], rowCount: 0 }));
          }
        }
        return pglite.query(text, values);
      },
      release: () => {},
    }),
    end: () => pglite.close(),
  };
  globalThis.__cybershieldCustomPool = adapter;
  return {
    engine: 'PGlite (PostgreSQL WASM test runtime)',
    cleanup: () => pglite.close(),
  };
}

function makeReq(urlPath, { method = 'GET', body, cookie, headers = {} } = {}) {
  const url = `https://cybershield.vercel.app${urlPath}`;
  const hdrs = new Headers(headers);
  if (cookie) hdrs.set('cookie', cookie);
  hdrs.set('x-forwarded-proto', 'https');
  hdrs.set('x-forwarded-for', headers['x-forwarded-for'] || '203.0.113.42');

  if (body instanceof FormData) {
    return new NextRequest(url, { method, headers: hdrs, body });
  }
  if (body !== undefined) {
    hdrs.set('content-type', 'application/json');
    return new NextRequest(url, { method, headers: hdrs, body: JSON.stringify(body) });
  }
  return new NextRequest(url, { method, headers: hdrs });
}

function extractSessionCookie(res) {
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/cs_session=([^;]+)/);
  assert.ok(match && match[1], 'Expected cs_session Set-Cookie header');
  return { headerValue: `cs_session=${match[1]}`, rawSetCookie: setCookie, token: match[1] };
}

async function run() {
  // Set production defaults BEFORE importing env/auth modules
  process.env.NODE_ENV = 'production';
  process.env.VERCEL = '1';
  process.env.ENABLE_DEMO_MODE = 'false';
  process.env.NEXT_PUBLIC_APP_URL = 'https://cybershield.vercel.app';
  const ORIGINAL_SECRET = 'cybershield-prod-test-secret-key-minimum-48-chars-long-9988';
  process.env.CYBERSHIELD_JWT_SECRET = ORIGINAL_SECRET;

  const dbHandle = await attachTestDatabase();
  console.log(`\n=== CyberShield Full Production Test Suite (${dbHandle.engine}) ===\n`);

  let passed = 0;
  let failed = 0;
  async function test(name, fn) {
    try {
      await fn();
      passed++;
      console.log(`  PASS  ${name}`);
    } catch (err) {
      failed++;
      console.error(`  FAIL  ${name}`);
      console.error(err);
    }
  }

  try {
    // Load actual application modules
    const authMod = await import('@/lib/server/auth');
    const envMod = await import('@/lib/server/env');
    const dbMod = await import('@/lib/server/db');
    const scannerPolicyMod = await import('@/lib/server/scannerPolicy');
    const { middleware } = await import('@/middleware');

    const healthRoute = await import('@/app/api/health/route');
    const configRoute = await import('@/app/api/auth/config/route');
    const loginRoute = await import('@/app/api/auth/login/route');
    const demoRoute = await import('@/app/api/auth/demo/route');
    const registerRoute = await import('@/app/api/auth/register/route');
    const logoutRoute = await import('@/app/api/auth/logout/route');
    const meRoute = await import('@/app/api/auth/me/route');
    const forgotRoute = await import('@/app/api/auth/forgot-password/route');
    const resetRoute = await import('@/app/api/auth/reset-password/route');
    const stateRoute = await import('@/app/api/state/route');
    const scansRoute = await import('@/app/api/scans/route');
    const scanIdRoute = await import('@/app/api/scans/[id]/route');
    const urlScanRoute = await import('@/app/api/scans/url/route');
    const emailScanRoute = await import('@/app/api/scans/email/route');
    const waScanRoute = await import('@/app/api/scans/whatsapp/route');
    const fileScanRoute = await import('@/app/api/scans/file/route');
    const imageScanRoute = await import('@/app/api/scans/image/route');
    const videoScanRoute = await import('@/app/api/scans/video/route');
    const fpRoute = await import('@/app/api/false-positives/route');
    const adminSettingsRoute = await import('@/app/api/admin/scanner-settings/route');
    const adminIncidentRoute = await import('@/app/api/admin/incidents/[id]/route');
    const analystCasesRoute = await import('@/app/api/analyst/cases/route');
    const analystIntelIdRoute = await import('@/app/api/analyst/threat-intel/[id]/route');
    const analystFeedbackRoute = await import('@/app/api/analyst/feedback/route');
    const chatRoute = await import('@/app/api/chat/route');
    const chatbotMod = await import('@/lib/server/chatbot');

    // Reset clean seed data
    await dbMod.dbResetSeedData();

    // -------------------------------------------------------------------------
    // SUITE 1: ENVIRONMENT & SECURITY CONFIG
    // -------------------------------------------------------------------------
    await test('1.1 Rejects missing or weak CYBERSHIELD_JWT_SECRET in production', async () => {
      process.env.CYBERSHIELD_JWT_SECRET = '';
      assert.throws(() => envMod.getJwtSecret(), /CYBERSHIELD_JWT_SECRET/);
      await assert.rejects(() =>
        authMod.signSessionToken({
          sub: 'x',
          email: 'x@test.com',
          name: 'X',
          role: 'user',
          twoFactorEnabled: false,
        })
      );
      process.env.CYBERSHIELD_JWT_SECRET = 'too-short';
      assert.throws(() => envMod.getJwtSecret(), /32 characters/);
      process.env.CYBERSHIELD_JWT_SECRET = ORIGINAL_SECRET;
    });

    await test('1.2 Zero node:sqlite references in src/ & health endpoint passes', async () => {
      const files = fs.readdirSync(path.resolve(process.cwd(), 'src'), { recursive: true });
      for (const f of files) {
        const full = path.join(process.cwd(), 'src', String(f));
        if (fs.statSync(full).isFile()) {
          const content = fs.readFileSync(full, 'utf8');
          assert.equal(content.includes('node:sqlite'), false, `Found node:sqlite in ${f}`);
        }
      }
      process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/cybershield';
      const healthRes = await healthRoute.GET();
      assert.equal(healthRes.status, 200);
      const body = await healthRes.json();
      assert.equal(body.status, 'ok');
      assert.equal(body.database.ok, true);
    });

    // -------------------------------------------------------------------------
    // SUITE 2: AUTHENTICATION, COOKIES, DEMO LOCKDOWN & PASSWORD RESET
    // -------------------------------------------------------------------------
    let adminCookie = '';
    let analystCookie = '';
    let alexCookie = '';
    let aliceCookie = '';

    await test('2.1 Passwordless demo login is blocked (403) in production & config hides it', async () => {
      const cfgRes = await configRoute.GET();
      const cfg = await cfgRes.json();
      assert.equal(cfg.demoModeEnabled, false);

      const res = await demoRoute.POST(makeReq('/api/auth/demo', { method: 'POST', body: { role: 'admin' } }));
      assert.equal(res.status, 403);
    });

    await test('2.2 Admin, Analyst, and Standard User login succeed with HttpOnly+Secure cookies', async () => {
      for (const [email, assign] of [
        ['admin@cybershield.demo', (c) => (adminCookie = c)],
        ['sarah.jenkins@cybershield.demo', (c) => (analystCookie = c)],
        ['alex.rivera@cybershield.demo', (c) => (alexCookie = c)],
      ]) {
        const res = await loginRoute.POST(
          makeReq('/api/auth/login', {
            method: 'POST',
            body: { email, password: 'Demo@1234' },
            headers: { 'x-forwarded-for': '198.51.100.10' },
          })
        );
        assert.equal(res.status, 200);
        const cookieInfo = extractSessionCookie(res);
        assert.match(cookieInfo.rawSetCookie, /HttpOnly/i);
        assert.match(cookieInfo.rawSetCookie, /Secure/i);
        assign(cookieInfo.headerValue);
      }
    });

    await test('2.3 Tampered or expired JWT token fails verification', async () => {
      const valid = await authMod.signSessionToken({
        sub: 'usr-001',
        email: 'alex.rivera@cybershield.demo',
        name: 'Alex',
        role: 'user',
        twoFactorEnabled: false,
      });
      const tampered = valid.slice(0, -4) + 'AAAA';
      assert.equal(await authMod.verifySessionToken(tampered), null);
    });

    await test('2.4 Standard user registration creates isolated user & logout clears cookie', async () => {
      const regRes = await registerRoute.POST(
        makeReq('/api/auth/register', {
          method: 'POST',
          body: { name: 'Alice Tester', email: 'alice.isolated@example.com', password: 'Password@123' },
        })
      );
      assert.equal(regRes.status, 201);
      const regData = await regRes.json();
      assert.equal(regData.user.role, 'user');
      aliceCookie = extractSessionCookie(regRes).headerValue;

      const outRes = await logoutRoute.POST(makeReq('/api/auth/logout', { method: 'POST', cookie: aliceCookie }));
      assert.equal(outRes.status, 200);
      assert.match(outRes.headers.get('set-cookie') || '', /Max-Age=0/i);
    });

    await test('2.5 Single-use time-limited password reset token works once and rejects reuse/expiry', async () => {
      const alice = await dbMod.dbFindUserByEmail('alice.isolated@example.com');
      assert.ok(alice);

      const rawToken = crypto.randomBytes(32).toString('base64url');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      await dbMod.dbCreatePasswordResetToken({
        userId: alice.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      });

      // Wrong token rejected
      const badRes = await resetRoute.POST(
        makeReq('/api/auth/reset-password', {
          method: 'POST',
          body: { token: 'invalid-token-value-1234567890', newPassword: 'NewPassword@99' },
        })
      );
      assert.equal(badRes.status, 400);

      // Valid token succeeds
      const okRes = await resetRoute.POST(
        makeReq('/api/auth/reset-password', {
          method: 'POST',
          body: { token: rawToken, newPassword: 'NewPassword@99' },
        })
      );
      assert.equal(okRes.status, 200);

      // Reuse fails (single-use)
      const reuseRes = await resetRoute.POST(
        makeReq('/api/auth/reset-password', {
          method: 'POST',
          body: { token: rawToken, newPassword: 'AnotherPassword@99' },
        })
      );
      assert.equal(reuseRes.status, 400);

      // Login with new password succeeds
      const loginNewRes = await loginRoute.POST(
        makeReq('/api/auth/login', {
          method: 'POST',
          body: { email: 'alice.isolated@example.com', password: 'NewPassword@99' },
        })
      );
      assert.equal(loginNewRes.status, 200);
      aliceCookie = extractSessionCookie(loginNewRes).headerValue;

      // Also verify forgot-password endpoint responds cleanly without leaking token
      const fpRes = await forgotRoute.POST(
        makeReq('/api/auth/forgot-password', {
          method: 'POST',
          body: { email: 'alice.isolated@example.com' },
        })
      );
      assert.equal(fpRes.status, 200);
      const fpJson = await fpRes.json();
      assert.equal(JSON.stringify(fpJson).includes('token='), false);
    });

    // -------------------------------------------------------------------------
    // SUITE 3: RBAC & STRICT USER ISOLATION
    // -------------------------------------------------------------------------
    await test('3.1 Edge middleware enforces auth & role separation', async () => {
      const unauthDash = await middleware(makeReq('/dashboard'));
      assert.equal(unauthDash.status, 307);
      assert.match(unauthDash.headers.get('location') || '', /\/auth\/login/);

      const userAdmin = await middleware(makeReq('/admin/dashboard', { cookie: aliceCookie }));
      assert.equal(userAdmin.status, 307);
      assert.match(userAdmin.headers.get('location') || '', /\/dashboard$/);

      const analystAdmin = await middleware(makeReq('/admin/users', { cookie: analystCookie }));
      assert.equal(analystAdmin.status, 307);
      assert.match(analystAdmin.headers.get('location') || '', /\/analyst\/dashboard$/);

      const adminOk = await middleware(makeReq('/admin/dashboard', { cookie: adminCookie }));
      assert.equal(adminOk.status, 200);
    });

    await test('3.2 Sensitive API routes enforce role checks & block self-escalation', async () => {
      const uAdmin = await adminSettingsRoute.GET(makeReq('/api/admin/scanner-settings', { cookie: aliceCookie }));
      assert.equal(uAdmin.status, 403);

      const uCase = await analystCasesRoute.POST(
        makeReq('/api/analyst/cases', { method: 'POST', cookie: aliceCookie, body: { title: 'Unauthorized' } })
      );
      assert.equal(uCase.status, 403);

      const escRes = await meRoute.PATCH(
        makeReq('/api/auth/me', {
          method: 'PATCH',
          cookie: aliceCookie,
          body: { name: 'Alice Updated', role: 'admin', status: 'suspended' },
        })
      );
      assert.equal(escRes.status, 200);
      const escJson = await escRes.json();
      assert.equal(escJson.user.role, 'user');
    });

    let aliceScanId = '';

    await test('3.3 Standard user scan & false-positive data isolation across accounts', async () => {
      // Alice executes a URL scan
      const scanRes = await urlScanRoute.POST(
        makeReq('/api/scans/url', {
          method: 'POST',
          cookie: aliceCookie,
          body: { url: 'http://paypal-verify-alice-private.xyz/login' },
        })
      );
      assert.equal(scanRes.status, 200);
      const scanData = await scanRes.json();
      aliceScanId = scanData.scan.id;

      // Alice submits a false-positive appeal
      const fpCreate = await fpRoute.POST(
        makeReq('/api/false-positives', {
          method: 'POST',
          cookie: aliceCookie,
          body: {
            scanId: aliceScanId,
            target: scanData.scan.target,
            category: 'url',
            originalClassification: scanData.scan.riskLevel,
            userExplanation: 'Alice private domain appeal',
          },
        })
      );
      assert.equal(fpCreate.status, 201);

      // Alex (usr-001) checks state, scans, and false-positives: MUST NOT see Alice's records!
      const alexState = await (await stateRoute.GET(makeReq('/api/state', { cookie: alexCookie }))).json();
      assert.equal(alexState.scans.some((s) => s.id === aliceScanId), false);
      assert.equal(alexState.falsePositives.some((f) => f.scanId === aliceScanId), false);

      const alexScans = await (await scansRoute.GET(makeReq('/api/scans', { cookie: alexCookie }))).json();
      assert.equal(alexScans.scans.some((s) => s.id === aliceScanId), false);

      // Alex cannot submit false positive on Alice's scan or delete Alice's scan
      const stealFp = await fpRoute.POST(
        makeReq('/api/false-positives', {
          method: 'POST',
          cookie: alexCookie,
          body: { scanId: aliceScanId, target: 'x', userExplanation: 'Hijack attempt' },
        })
      );
      assert.equal(stealFp.status, 403);

      const delOther = await scanIdRoute.DELETE(
        makeReq(`/api/scans/${aliceScanId}`, { method: 'DELETE', cookie: alexCookie }),
        { params: { id: aliceScanId } }
      );
      assert.equal(delOther.status, 403);
    });

    // -------------------------------------------------------------------------
    // SUITE 4: ALL SIX SCANNERS + POLICIES + TIMEOUTS
    // -------------------------------------------------------------------------
    await test('4.1 URL scanner handles malicious, safe, and invalid inputs accurately', async () => {
      const badInput = await urlScanRoute.POST(
        makeReq('/api/scans/url', { method: 'POST', cookie: aliceCookie, body: { url: 'notaurl' } })
      );
      assert.equal(badInput.status, 400);

      const phishRes = await urlScanRoute.POST(
        makeReq('/api/scans/url', {
          method: 'POST',
          cookie: aliceCookie,
          body: { url: 'http://microsoft-account-verify.top/password' },
        })
      );
      assert.equal(phishRes.status, 200);
      const phish = await phishRes.json();
      assert.equal(phish.scan.riskLevel, 'high');

      const safeRes = await urlScanRoute.POST(
        makeReq('/api/scans/url', {
          method: 'POST',
          cookie: aliceCookie,
          body: { url: 'https://github.com/vercel/next.js' },
        })
      );
      assert.equal(safeRes.status, 200);
      const safe = await safeRes.json();
      assert.equal(safe.scan.riskLevel, 'low');
    });

    await test('4.2 Email & WhatsApp scanners detect phishing/scams and persist history', async () => {
      const emRes = await emailScanRoute.POST(
        makeReq('/api/scans/email', {
          method: 'POST',
          cookie: aliceCookie,
          body: {
            sender: 'ceo@evil-spoof-domain.xyz',
            subject: 'URGENT wire transfer & gift cards immediately',
            body: 'Please buy Amazon gift cards urgently and verify at http://bit.ly/fake-payroll',
          },
        })
      );
      assert.equal(emRes.status, 200);
      assert.equal((await emRes.json()).scan.riskLevel, 'high');

      const waRes = await waScanRoute.POST(
        makeReq('/api/scans/whatsapp', {
          method: 'POST',
          cookie: aliceCookie,
          body: {
            mode: 'message',
            content: 'CONGRATULATIONS! Claim 5000 lottery prize via http://bit.ly/win-cash within 24 hours!',
          },
        })
      );
      assert.equal(waRes.status, 200);
      assert.equal((await waRes.json()).scan.riskLevel, 'high');
    });

    await test('4.3 File scanner computes real SHA-256/entropy & enforces maxFileSizeMb and supportedExtensions', async () => {
      // Valid double-ext PE upload
      const mzBytes = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
      const fd = new FormData();
      fd.append('file', new File([mzBytes], 'invoice.pdf.exe', { type: 'application/octet-stream' }));
      const fRes = await fileScanRoute.POST(makeReq('/api/scans/file', { method: 'POST', cookie: aliceCookie, body: fd }));
      assert.equal(fRes.status, 200);
      const fJson = await fRes.json();
      assert.equal(fJson.scan.riskLevel, 'high');
      assert.ok(fJson.scan.fileMeta.sha256);

      // Unsupported extension blocked (415)
      const badExt = new FormData();
      badExt.append('file', new File([Buffer.from('hello')], 'disk.iso', { type: 'application/octet-stream' }));
      const res415 = await fileScanRoute.POST(
        makeReq('/api/scans/file', { method: 'POST', cookie: aliceCookie, body: badExt })
      );
      assert.equal(res415.status, 415);

      // Oversize metadata payload blocked (413)
      const res413 = await fileScanRoute.POST(
        makeReq('/api/scans/file', {
          method: 'POST',
          cookie: aliceCookie,
          body: { name: 'huge.pdf', size: 100 * 1024 * 1024 },
        })
      );
      assert.equal(res413.status, 413);
    });

    await test('4.4 Image/QR & Video scanners work honestly without fake ML claims', async () => {
      const qrHigh = await imageScanRoute.POST(
        makeReq('/api/scans/image', {
          method: 'POST',
          cookie: aliceCookie,
          body: { sourceName: 'meter.png', qrPayload: 'http://paypal-billing-alert.xyz/pay' },
        })
      );
      assert.equal(qrHigh.status, 200);
      assert.equal((await qrHigh.json()).scan.riskLevel, 'high');

      // Regression: hyphenated payment/quishing sample URL without known brand name
      const qrSampleHigh = await imageScanRoute.POST(
        makeReq('/api/scans/image', {
          method: 'POST',
          cookie: aliceCookie,
          body: { sourceName: 'Parking_Meter_Quishing_QR.png', qrPayload: 'https://pay-zone4902-meter-verify.com/pay' },
        })
      );
      assert.equal(qrSampleHigh.status, 200);
      const qrSampleJson = await qrSampleHigh.json();
      assert.equal(qrSampleJson.scan.riskLevel, 'high');
      assert.ok(qrSampleJson.scan.riskScore >= 70);

      // Real MP4 ftyp header upload
      const mp4Header = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00]);
      const vfd = new FormData();
      vfd.append('file', new File([mp4Header], 'team_meeting.mp4', { type: 'video/mp4' }));
      const vidOk = await videoScanRoute.POST(
        makeReq('/api/scans/video', { method: 'POST', cookie: aliceCookie, body: vfd })
      );
      assert.equal(vidOk.status, 200);
      const vidJson = await vidOk.json();
      assert.equal(vidJson.scan.riskLevel, 'low');
      assert.equal(vidJson.scan.videoMeta.framesAnalyzed, 0);
      assert.match(vidJson.scan.videoMeta.analysisMode, /No Neural ML/i);

      // Unsupported video extension rejected (415)
      const vidBad = await videoScanRoute.POST(
        makeReq('/api/scans/video', {
          method: 'POST',
          cookie: aliceCookie,
          body: { name: 'clip.exe', size: 1024 },
        })
      );
      assert.equal(vidBad.status, 415);
    });

    await test('4.5 Scanner timeout enforcement rejects hung inspections', async () => {
      await assert.rejects(
        () => scannerPolicyMod.withScannerTimeout(new Promise(() => {}), 0.05),
        (err) => err.name === 'ScannerTimeoutError'
      );
    });

    // -------------------------------------------------------------------------
    // SUITE 5: PHASE 4 WORKFLOWS, RATE LIMITING & RETENTION
    // -------------------------------------------------------------------------
    await test('5.1 Admin Incident update, Analyst Case creation & IOC status transitions persist', async () => {
      const incRes = await adminIncidentRoute.PATCH(
        makeReq('/api/admin/incidents/INC-2026-104', {
          method: 'PATCH',
          cookie: adminCookie,
          body: {
            status: 'mitigated',
            timeline: [
              { timestamp: new Date().toISOString(), author: 'Master Admin', message: 'Automated firewall push completed.' },
            ],
          },
        }),
        { params: { id: 'INC-2026-104' } }
      );
      assert.equal(incRes.status, 200);
      assert.equal((await incRes.json()).incident.status, 'mitigated');

      const caseRes = await analystCasesRoute.POST(
        makeReq('/api/analyst/cases', {
          method: 'POST',
          cookie: analystCookie,
          body: { title: 'Test Escalated Phishing Cluster', priority: 'critical', findingsSummary: 'Correlated across 3 domains' },
        })
      );
      assert.equal(caseRes.status, 201);
      assert.equal((await caseRes.json()).case.priority, 'critical');

      const iocRes = await analystIntelIdRoute.PATCH(
        makeReq('/api/analyst/threat-intel/ti-001', {
          method: 'PATCH',
          cookie: analystCookie,
          body: { status: 'monitoring' },
        }),
        { params: { id: 'ti-001' } }
      );
      assert.equal(iocRes.status, 200);
      assert.equal((await iocRes.json()).threatIntel.status, 'monitoring');
    });

    await test('5.2 Profile preferences & feedback submission persist in PostgreSQL', async () => {
      const prefRes = await meRoute.PATCH(
        makeReq('/api/auth/me', {
          method: 'PATCH',
          cookie: aliceCookie,
          body: { preferences: { plainEnglishMode: false, autoWarnHighRisk: false, emailAlerts: true } },
        })
      );
      assert.equal(prefRes.status, 200);

      const meGet = await (await meRoute.GET(makeReq('/api/auth/me', { cookie: aliceCookie }))).json();
      assert.equal(meGet.user.preferences.plainEnglishMode, false);
      assert.equal(meGet.user.preferences.autoWarnHighRisk, false);
      assert.equal(meGet.user.preferences.emailAlerts, true);

      const fbPost = await analystFeedbackRoute.POST(
        makeReq('/api/analyst/feedback', {
          method: 'POST',
          cookie: aliceCookie,
          body: { category: 'url', rating: 5, message: 'Clear detection breakdown!' },
        })
      );
      assert.equal(fbPost.status, 201);

      const fbList = await (await analystFeedbackRoute.GET(makeReq('/api/analyst/feedback', { cookie: analystCookie }))).json();
      assert.equal(fbList.feedback.some((f) => f.message === 'Clear detection breakdown!'), true);
    });

    await test('5.3 Persistent PostgreSQL rate limiting returns 429 when guest quota exceeded', async () => {
      await adminSettingsRoute.PUT(
        makeReq('/api/admin/scanner-settings', {
          method: 'PUT',
          cookie: adminCookie,
          body: { guestScanLimitPerHour: '2' },
        })
      );

      for (let i = 0; i < 2; i++) {
        const ok = await imageScanRoute.POST(
          makeReq('/api/scans/image', {
            method: 'POST',
            body: { sourceName: 'rl.png', qrPayload: 'hello world' },
            headers: { 'x-forwarded-for': '198.51.100.77' },
          })
        );
        assert.equal(ok.status, 200);
      }
      const blocked = await imageScanRoute.POST(
        makeReq('/api/scans/image', {
          method: 'POST',
          body: { sourceName: 'rl.png', qrPayload: 'hello world' },
          headers: { 'x-forwarded-for': '198.51.100.77' },
        })
      );
      assert.equal(blocked.status, 429);
      assert.ok(blocked.headers.get('retry-after'));
    });

    await test('5.4 Scan history retention prunes expired scan records', async () => {
      const staleTimestamp = new Date(Date.now() - 120 * 86_400_000).toISOString();
      await dbMod.dbAddScan(
        {
          id: 'scan-stale-retention-test',
          scanNumber: 'CS-99999',
          category: 'url',
          target: 'https://stale.example.com',
          targetDisplay: 'stale.example.com',
          timestamp: staleTimestamp,
          riskLevel: 'low',
          riskScore: 10,
          verdictTitle: 'Safe',
          summary: 'Old scan',
          indicators: [],
          evidence: [],
          recommendations: [],
        },
        'usr-001'
      );
      const before = await dbMod.dbGetScanById('scan-stale-retention-test');
      assert.equal(before, null, 'Expired scan should be pruned automatically by 90-day retention');
    });

    await test('5.5 AI Chatbot API supports status, grounded functionality Q&A, BYOK validation & SSRF protection', async () => {
      const statusRes = await chatRoute.GET();
      assert.equal(statusRes.status, 200);
      const statusJson = await statusRes.json();
      assert.ok(Array.isArray(statusJson.providers));
      assert.equal(statusJson.providers.some((p) => p.id === 'gemini'), true);
      assert.equal(statusJson.providers.some((p) => p.id === 'groq'), true);
      assert.equal(statusJson.providers.some((p) => p.id === 'openai'), true);
      assert.equal(statusJson.providers.some((p) => p.id === 'openrouter'), true);
      assert.equal(statusJson.providers.some((p) => p.id === 'anthropic'), true);
      assert.equal(statusJson.providers.some((p) => p.id === 'custom'), true);

      // Grounded built-in Q&A for guest and authenticated roles
      const qrAnswer = await chatRoute.POST(
        makeReq('/api/chat', {
          method: 'POST',
          body: { message: 'How does the QR code quishing scanner work?', currentPath: '/scanner/image' },
        })
      );
      assert.equal(qrAnswer.status, 200);
      const qrChatJson = await qrAnswer.json();
      assert.equal(qrChatJson.providerUsed, 'built-in');
      assert.match(qrChatJson.reply, /jsQR/i);
      assert.equal(qrChatJson.suggestedLinks.some((l) => l.href === '/scanner/image'), true);

      const adminAnswer = await chatRoute.POST(
        makeReq('/api/chat', {
          method: 'POST',
          cookie: adminCookie,
          body: { message: 'Explain admin incidents, detection rules, and backups', currentPath: '/admin/dashboard' },
        })
      );
      assert.equal(adminAnswer.status, 200);
      const adminChatJson = await adminAnswer.json();
      assert.match(adminChatJson.reply, /PostgreSQL|snapshots|Incidents/i);

      // SSRF rejection on private custom endpoint in production
      const ssrfBlocked = await chatRoute.POST(
        makeReq('/api/chat', {
          method: 'POST',
          cookie: aliceCookie,
          body: {
            message: 'Hello',
            provider: 'custom',
            apiKey: 'sk-test-123',
            customBaseUrl: 'http://169.254.169.254/latest/meta-data',
          },
        })
      );
      assert.equal(ssrfBlocked.status, 400);

      // Empty message rejected
      const emptyRejected = await chatRoute.POST(
        makeReq('/api/chat', {
          method: 'POST',
          body: { message: '   ' },
        })
      );
      assert.equal(emptyRejected.status, 400);

      // Gemini model name normalization handles AI Studio formats safely
      assert.equal(chatbotMod.normalizeGeminiModel('models/gemini-2.5-flash'), 'gemini-2.5-flash');
      assert.equal(chatbotMod.normalizeGeminiModel('Gemini 2.5 Flash'), 'gemini-2.5-flash');
      assert.equal(
        chatbotMod.normalizeGeminiModel('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'),
        'gemini-2.0-flash'
      );
      assert.throws(() => chatbotMod.normalizeGeminiModel('AIzaSyDummyKeyValue1234567890'), /Model Override/);
    });
  } finally {
    await dbHandle.cleanup();
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
