const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const outputPath = path.join(__dirname, 'CyberShield_Complete_Testing_Plan.pdf');

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 48, bottom: 48, left: 45, right: 45 },
  bufferPages: true,
  info: {
    Title: 'CyberShield - Complete Functional & Production Testing Plan',
    Author: 'CyberShield Engineering & QA',
    Subject: 'End-to-End Testing Plan for Auth, RBAC, Scanners, Supabase PostgreSQL & Vercel',
    Keywords: 'CyberShield, Testing Plan, QA, PostgreSQL, Supabase, Vercel, Security',
    CreationDate: new Date(),
  },
});

const writeStream = fs.createWriteStream(outputPath);
doc.pipe(writeStream);

const C_BG_DARK = '#041019';
const C_PRIMARY = '#0D9488'; // Teal primary
const C_PRIMARY_ACCENT = '#14B8A6';
const C_SECONDARY = '#2563EB';
const C_TEXT_MAIN = '#1E293B';
const C_TEXT_MUTED = '#64748B';
const C_LINE = '#CBD5E1';
const C_RISK_HIGH = '#DC2626';
const C_RISK_MED = '#D97706';
const C_RISK_LOW = '#059669';

const PAGE_BOTTOM = 775;
const CONTENT_WIDTH = 505;
const LEFT_X = 45;

function ensureSpace(neededHeight) {
  if (doc.y + neededHeight > PAGE_BOTTOM) {
    doc.addPage();
  }
}

function addSectionHeader(title, subtitle = null) {
  doc.addPage();
  doc.rect(LEFT_X, 45, CONTENT_WIDTH, 3).fill(C_PRIMARY_ACCENT);
  doc.y = 58;
  doc.font('Helvetica-Bold').fontSize(16.5).fillColor(C_PRIMARY).text(title, LEFT_X);
  if (subtitle) {
    doc.font('Helvetica-Oblique').fontSize(9.5).fillColor(C_TEXT_MUTED).text(subtitle, LEFT_X);
  }
  doc.moveDown(0.35);
  doc.strokeColor(C_LINE).lineWidth(0.8).moveTo(LEFT_X, doc.y).lineTo(LEFT_X + CONTENT_WIDTH, doc.y).stroke();
  doc.moveDown(0.6);
}

function addSubSection(title) {
  ensureSpace(36);
  doc.moveDown(0.35);
  doc.font('Helvetica-Bold').fontSize(11.5).fillColor(C_SECONDARY).text(title, LEFT_X);
  doc.moveDown(0.25);
}

function addParagraph(text) {
  doc.font('Helvetica').fontSize(9).fillColor(C_TEXT_MAIN);
  const h = doc.heightOfString(text, { width: CONTENT_WIDTH, lineGap: 2 });
  ensureSpace(h + 10);
  doc.text(text, LEFT_X, doc.y, { width: CONTENT_WIDTH, lineGap: 2 });
  doc.moveDown(0.35);
}

function addBullet(title, desc) {
  const full = `${title}: ${desc}`;
  doc.font('Helvetica').fontSize(8.8);
  const h = doc.heightOfString(full, { width: CONTENT_WIDTH - 14, lineGap: 1.5 });
  ensureSpace(h + 8);
  const y = doc.y;
  doc.font('Helvetica-Bold').fontSize(8.8).fillColor(C_PRIMARY).text('• ', LEFT_X + 6, y, { continued: true });
  doc.font('Helvetica-Bold').fillColor(C_TEXT_MAIN).text(`${title}: `, { continued: true });
  doc.font('Helvetica').fillColor(C_TEXT_MAIN).text(desc, { width: CONTENT_WIDTH - 14 });
  doc.moveDown(0.2);
}

function addCallout(title, text, type = 'info') {
  let border = C_PRIMARY_ACCENT;
  let bg = '#F0FDFA';
  if (type === 'warning') {
    border = C_RISK_MED;
    bg = '#FFFBEB';
  } else if (type === 'danger') {
    border = C_RISK_HIGH;
    bg = '#FEF2F2';
  }
  doc.font('Helvetica-Bold').fontSize(9.2);
  const th = doc.heightOfString(title, { width: CONTENT_WIDTH - 24 });
  doc.font('Helvetica').fontSize(8.4);
  const bh = doc.heightOfString(text, { width: CONTENT_WIDTH - 24, lineGap: 1.5 });
  const totalH = th + bh + 18;
  ensureSpace(totalH + 8);

  const y = doc.y + 2;
  doc.rect(LEFT_X, y, CONTENT_WIDTH, totalH).fillAndStroke(bg, border);
  doc.rect(LEFT_X, y, 4, totalH).fill(border);
  doc.font('Helvetica-Bold').fontSize(9.2).fillColor(border).text(title, LEFT_X + 12, y + 7, { width: CONTENT_WIDTH - 24 });
  doc.font('Helvetica').fontSize(8.4).fillColor(C_TEXT_MAIN).text(text, LEFT_X + 12, y + 10 + th, {
    width: CONTENT_WIDTH - 24,
    lineGap: 1.5,
  });
  doc.y = y + totalH + 8;
}

function addDynamicTable(headers, rows, colWidths) {
  const padX = 5;
  const padY = 5;
  const headerH = 22;

  function drawHeader() {
    ensureSpace(headerH + 24);
    const y = doc.y;
    doc.rect(LEFT_X, y, CONTENT_WIDTH, headerH).fill('#E2E8F0');
    let x = LEFT_X;
    headers.forEach((h, i) => {
      doc.font('Helvetica-Bold').fontSize(8).fillColor(C_TEXT_MAIN).text(h, x + padX, y + 6, {
        width: colWidths[i] - padX * 2,
        align: 'left',
      });
      x += colWidths[i];
    });
    doc.y = y + headerH;
  }

  drawHeader();

  rows.forEach((row, rIdx) => {
    let maxH = 14;
    row.forEach((cell, cIdx) => {
      doc.font(cIdx === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(7.8);
      const ch = doc.heightOfString(String(cell), { width: colWidths[cIdx] - padX * 2, lineGap: 1.2 });
      if (ch > maxH) maxH = ch;
    });
    const rowH = maxH + padY * 2;

    if (doc.y + rowH > PAGE_BOTTOM) {
      doc.addPage();
      doc.y = 50;
      drawHeader();
    }

    const y = doc.y;
    if (rIdx % 2 === 0) {
      doc.rect(LEFT_X, y, CONTENT_WIDTH, rowH).fill('#F8FAFC');
    }
    doc.strokeColor(C_LINE).lineWidth(0.5).moveTo(LEFT_X, y + rowH).lineTo(LEFT_X + CONTENT_WIDTH, y + rowH).stroke();

    let x = LEFT_X;
    row.forEach((cell, cIdx) => {
      doc.font(cIdx === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(7.8).fillColor(cIdx === 0 ? C_PRIMARY : C_TEXT_MAIN);
      doc.text(String(cell), x + padX, y + padY, {
        width: colWidths[cIdx] - padX * 2,
        lineGap: 1.2,
      });
      x += colWidths[cIdx];
    });

    doc.y = y + rowH;
  });

  doc.moveDown(0.6);
}

// ============================================================================
// COVER PAGE
// ============================================================================
doc.rect(0, 0, 595, 842).fill(C_BG_DARK);
doc.rect(LEFT_X, 45, CONTENT_WIDTH, 4).fill('#2DD4BF');
doc.rect(LEFT_X, 53, 150, 2).fill('#38BDF8');

doc.y = 140;
doc.font('Helvetica-Bold').fontSize(34).fillColor('#FFFFFF').text('CyberShield', LEFT_X);
doc.moveDown(0.2);
doc.font('Helvetica-Bold').fontSize(17).fillColor('#2DD4BF').text('Complete Functional & Production Testing Plan');
doc.moveDown(0.5);
doc.font('Helvetica').fontSize(11).fillColor('#94A3B8').text(
  'End-to-End QA Verification Blueprint for Next.js App Router, Supabase PostgreSQL, Security Hardening, Six Threat Scanners, RBAC Workflows & Vercel Deployment',
  LEFT_X,
  doc.y,
  { width: CONTENT_WIDTH, lineGap: 3 }
);

doc.moveDown(2.5);
doc.strokeColor('#1E293B').lineWidth(1).moveTo(LEFT_X, doc.y).lineTo(LEFT_X + CONTENT_WIDTH, doc.y).stroke();
doc.moveDown(1.5);

const metaY = doc.y;
doc.rect(LEFT_X, metaY, CONTENT_WIDTH, 168).fillAndStroke('#0A1929', '#1E3A5F');
doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#2DD4BF').text('TEST SUITE SCOPE & ARCHITECTURE', LEFT_X + 16, metaY + 14);
doc.font('Helvetica').fontSize(9.2).fillColor('#E2E8F0');
const metaLines = [
  '• Target Application: CyberShield v1.0 / Next.js 14.2.15 (68 App Routes + Edge Middleware)',
  '• Database Backend: Supabase PostgreSQL 17 (CyberShield-Production, Transaction Pooler :6543 + RLS)',
  '• Security Controls: HS256 JWT (HttpOnly/Secure), bcryptjs, Per-User Isolation, Persistent Rate Limiting',
  '• Scanner Engines Covered: URL, Email, WhatsApp, File, Image/QR, and Video Container Inspection',
  '• Roles Verified: Public Guest, Standard User, Security Analyst (SOC), and System Administrator',
  '• Automated Test Harnesses: scripts/test-pg-migration.mjs (7 cases), scripts/test-production-suite.mjs (19 cases)',
  '• Live DB Verification: scripts/verify-live-db.mjs & scripts/run-migrations.mjs',
];
let ly = metaY + 36;
metaLines.forEach((line) => {
  doc.text(line, LEFT_X + 16, ly, { width: CONTENT_WIDTH - 32 });
  ly += 18;
});

doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#64748B').text(
  'CYBERSHIELD QUALITY ASSURANCE & RELEASE VERIFICATION PLAN — GENERATED FOR PRODUCTION DEPLOYMENT',
  LEFT_X,
  775,
  { width: CONTENT_WIDTH, align: 'center' }
);

// ============================================================================
// SECTION 1: ENVIRONMENT, TEST COMMANDS & DEMO CREDENTIALS
// ============================================================================
addSectionHeader('1. Test Environment, Commands & Demo Accounts', 'Prerequisites, automated scripts, and verified credentials in Supabase');

addParagraph(
  'Before executing manual browser QA or releasing to Vercel production, confirm that your environment (.env.local locally or Vercel Project Settings in cloud) configures DATABASE_URL (Supabase Transaction Pooler :6543 with ?sslmode=require), CYBERSHIELD_JWT_SECRET (>=32 chars), NEXT_PUBLIC_APP_URL, and ENABLE_DEMO_MODE=false.'
);

addSubSection('1.1 Automated & Live Verification Commands');
addDynamicTable(
  ['Command', 'Purpose', 'Expected Pass Criteria'],
  [
    ['node scripts/test-pg-migration.mjs', 'PostgreSQL DDL, SQLite migration, transactions, CHECK constraint, SQLi & concurrency', '7 passed, 0 failed'],
    ['node scripts/test-production-suite.mjs', 'Auth, RBAC, isolation, all 6 scanners, Phase 4 UI APIs, rate limits, retention', '19 passed, 0 failed'],
    ['node --env-file=.env.local scripts/run-migrations.mjs', 'Applies 001_initial_schema.sql idempotently on live Supabase DATABASE_URL', 'Exits 0 cleanly'],
    ['node --env-file=.env.local scripts/verify-live-db.mjs', 'Verifies /api/health, live Admin login & /api/state counts on Supabase', 'HTTP 200 & database.ok=true'],
    ['pnpm run build', 'Full TypeScript check & Next.js production bundle verification', '68/68 routes + Middleware built'],
  ],
  [185, 195, 125]
);

addSubSection('1.2 Seeded Accounts in Supabase (public.users)');
addDynamicTable(
  ['Role', 'Email', 'Password', 'Status & Purpose'],
  [
    ['Admin', 'admin@cybershield.demo', 'Demo@1234', 'Active — Platform governance, incidents, rules, backups'],
    ['Analyst', 'sarah.jenkins@cybershield.demo (or analyst@cybershield.demo)', 'Demo@1234', 'Active — SOC queue, cases, IOCs, FP review'],
    ['Analyst', 'david.chen@cybershield.demo / elena.rostova@cybershield.demo', 'Demo@1234', 'Active — Secondary SOC analyst accounts'],
    ['User', 'alex.rivera@cybershield.demo (or user@cybershield.demo)', 'Demo@1234', 'Active — Personal dashboard, scanners, isolated history'],
    ['User', 'j.sterling@external-contractor.com', 'Demo@1234', 'Suspended — Verify login rejection (HTTP 403)'],
    ['User', 'sophia.patel@acme-enterprises.org', 'Demo@1234', 'Pending (last_active=NULL -> "Never") — Nullable timestamp check'],
  ],
  [55, 185, 65, 200]
);

addCallout(
  'Important Note on Production Demo Lockdown',
  'When NODE_ENV=production or ENABLE_DEMO_MODE=false, passwordless quick-login buttons are hidden in /auth/login and POST /api/auth/demo returns HTTP 403 Forbidden. Always sign in via email + password in production.',
  'info'
);

// ============================================================================
// SECTION 2: INFRASTRUCTURE, DATABASE & MIGRATION TESTS
// ============================================================================
addSectionHeader('2. Database, Migration & Environment Tests', 'PostgreSQL connectivity, RLS lockdown, transactions & retention');

addDynamicTable(
  ['Test ID', 'Feature / Endpoint', 'Steps / Test Input', 'Expected Result'],
  [
    ['TC-DB-01', 'Health Check (/api/health)', 'GET /api/health with valid .env.local or Vercel env', 'HTTP 200; status="ok"; database.ok=true with live latencyMs'],
    ['TC-DB-02', 'Missing / Weak JWT Secret', 'Unset CYBERSHIELD_JWT_SECRET or set <32 chars with NODE_ENV=production', 'Throws error / /api/health reports valid=false (fails closed)'],
    ['TC-DB-03', 'Supabase Pooler TLS (:6543)', 'Connect using aws-0-ap-south-1.pooler.supabase.com:6543?sslmode=require', 'No SELF_SIGNED_CERT_IN_CHAIN error; query succeeds'],
    ['TC-DB-04', 'Supabase RLS & Data API Lock', 'Query /rest/v1/users on Supabase with anon key', 'Access denied / 0 rows exposed; private columns protected'],
    ['TC-DB-05', 'Transaction Atomicity', 'Trigger error inside withTransaction() or execute high-risk scan', 'Error rolls back partial writes; valid high/medium scan auto-creates investigation'],
    ['TC-DB-06', 'SQL Injection Neutralization', 'Login with email="admin@cybershield.demo\' OR \'1\'=\'1"', 'Returns HTTP 401; parameterized $1 query prevents bypass'],
    ['TC-DB-07', 'History Retention Policy', 'Insert scan timestamp older than historyRetentionDays (90d)', 'Expired scan pruned automatically via dbPruneExpiredScans()'],
    ['TC-DB-08', 'Zero SQLite Runtime', 'Inspect src/ directory and next.config.mjs', 'Zero node:sqlite references in Next.js runtime bundle'],
  ],
  [60, 115, 165, 165]
);

// ============================================================================
// SECTION 3: AUTHENTICATION, RBAC & ISOLATION TESTS
// ============================================================================
addSectionHeader('3. Authentication, Authorization & Isolation Tests', 'Login, registration, cookies, password reset, Edge RBAC & tenant isolation');

addDynamicTable(
  ['Test ID', 'Test Case', 'Steps / Test Input', 'Expected Result'],
  [
    ['TC-AUTH-01', 'Role Logins (Admin/Analyst/User)', 'Submit valid credentials on /auth/login for all 3 roles', 'HTTP 200; cs_session cookie (HttpOnly, SameSite=Lax, Secure on HTTPS); redirects to role dashboard'],
    ['TC-AUTH-02', 'Invalid Credentials Uniformity', 'Submit wrong password OR unregistered email', 'HTTP 401 with uniform "Invalid email or password." message (no user enumeration)'],
    ['TC-AUTH-03', 'Suspended User Block', 'Sign in as j.sterling@external-contractor.com / Demo@1234', 'HTTP 403 account suspended error'],
    ['TC-AUTH-04', 'Self Registration (/auth/register)', 'Register new user with >=8 char password', 'HTTP 201; role forced to "user"; bcrypt hash stored in Supabase'],
    ['TC-AUTH-05', 'Demo Endpoint Blocked in Prod', 'POST /api/auth/demo {"role":"admin"} in production', 'HTTP 403 Forbidden; /api/auth/config returns demoModeEnabled=false'],
    ['TC-AUTH-06', 'Async Logout Clearing', 'Click Sign Out on Sidebar or Profile pages', 'Awaits POST /api/auth/logout, sets Max-Age=0 cookie, redirects to /; protected routes block access'],
    ['TC-AUTH-07', 'Forgot & Reset Password', 'POST /api/auth/forgot-password, open /auth/reset-password?token=...', '32-byte random token stored as SHA-256 hash (30m expiry); updates password once; reuse returns 400'],
    ['TC-RBAC-01', 'Edge Middleware Guards', 'Unauthenticated request to /dashboard; User to /admin/dashboard; Analyst to /admin/users', 'Unauth -> /auth/login; User -> /dashboard; Analyst -> /analyst/dashboard'],
    ['TC-RBAC-02', 'API Privilege Escalation Block', 'User calls GET /api/admin/scanner-settings, POST /api/analyst/cases, or PATCH /api/auth/me {role:"admin"}', 'Admin/Analyst endpoints return HTTP 403; /api/auth/me ignores role/status fields'],
    ['TC-ISO-01', 'Multi-User Scan & FP Isolation', 'Register User B; User B runs scan & files FP appeal; Alex (usr-001) queries state/scans/FPs and tries DELETE', 'Alex sees zero of User B\'s scans/FPs; DELETE or cross-appeal on User B\'s scan returns HTTP 403'],
  ],
  [65, 115, 165, 160]
);

// ============================================================================
// SECTION 4: ALL SIX SCANNERS & POLICY TESTS
// ============================================================================
addSectionHeader('4. Security Scanners & Policy Enforcement Tests', 'Functional, malicious, invalid, oversize, rate-limit & timeout tests across all 6 scanners');

addDynamicTable(
  ['Test ID', 'Scanner & Route', 'Test Inputs (Valid / Malicious / Invalid)', 'Expected Verdict & Backend Behavior'],
  [
    ['TC-URL-01', 'URL Scanner (/scanner/url)', 'Malicious: http://paypal-secure-login-verify.xyz/auth', 'High Risk (score >= threshold); detects typosquatting, risky TLD, lure path; writes scan + investigation'],
    ['TC-URL-02', 'URL Scanner (/scanner/url)', 'Safe: https://github.com/vercel/next.js | Invalid: "not-a-url"', 'Safe -> Low Risk; Invalid -> HTTP 400 validation error'],
    ['TC-URL-03', 'External Intel (Optional Keys)', 'With VIRUSTOTAL_API_KEY / GOOGLE_SAFE_BROWSING_API_KEY / ABUSEIPDB_API_KEY / ALIEN_OTX configured', 'Appends [External API] evidence lines; falls back cleanly to local checks when keys absent'],
    ['TC-EML-01', 'Email Analyzer (/scanner/email)', 'Sender: ceo@evil-spoof-domain.xyz, Subject: URGENT wire transfer, Body with http://bit.ly/fake', 'High Risk BEC verdict; evaluates SPF/DKIM/DMARC & embedded links; creates SOC investigation'],
    ['TC-WA-01', 'WhatsApp Inspector (/scanner/whatsapp)', 'CONGRATULATIONS! Claim $5000 prize at http://bit.ly/win-cash within 24 hours!', 'High Risk viral scam verdict; extracts and inspects embedded URLs'],
    ['TC-FIL-01', 'File Scanner (/scanner/file)', 'Upload MZ header bytes named invoice.pdf.exe', 'High Risk; real SHA-256, MD5, Shannon entropy, MZ magic-byte & double-extension flags'],
    ['TC-FIL-02', 'File Policy: Size & Extensions', 'Upload > maxFileSizeMb (100 MB) OR unsupported extension (disk.iso)', 'Oversize -> HTTP 413 Payload Too Large; Unsupported ext -> HTTP 415 Unsupported Media Type'],
    ['TC-QR-01', 'QR / Image Scanner (/scanner/image)', 'Upload QR decoding to http://paypal-billing-alert.xyz/pay vs "upi:merchant" vs blank image', 'URL -> High Quishing; Payment URI -> Medium; Blank -> Inconclusive'],
    ['TC-VID-01', 'Video Scanner (/scanner/video)', 'Upload MP4 (ftyp header) via FormData vs scam filename vs clip.exe', 'Valid MP4 -> Low, framesAnalyzed=0, honest "No Neural ML" label; .exe -> HTTP 415'],
    ['TC-POL-01', 'Rate Limiting (PostgreSQL)', 'Exceed guestScanLimitPerHour (set to 2) from same IP without session', '3rd request returns HTTP 429 Too Many Requests with Retry-After & X-RateLimit-* headers'],
    ['TC-POL-02', 'Scanner Timeout Enforcement', 'Simulated slow inspection exceeding scanTimeoutSec', 'Aborts cleanly with HTTP 504 Gateway Timeout (ScannerTimeoutError)'],
  ],
  [58, 108, 165, 174]
);

// ============================================================================
// SECTION 5: STANDARD USER, ANALYST & ADMIN WORKFLOW TESTS
// ============================================================================
addSectionHeader('5. Role-Specific UI & Workflow Integration Tests', 'Standard User, Security Analyst (SOC), and System Administrator verification');

addSubSection('5.1 Standard User Workflows');
addDynamicTable(
  ['Test ID', 'Page / Route', 'Action & Input', 'Expected Result (Persisted in Supabase)'],
  [
    ['TC-USR-01', '/dashboard & /history', 'Filter by risk (Dangerous/Caution/Safe), search scan target, inspect dossier modal, delete own scan', 'Live filtering & pagination work; delete removes scan from Supabase & history list'],
    ['TC-USR-02', '/profile (Preferences)', 'Toggle Plain-English Explanations, Automatic High-Risk Warning, Scan Notifications; reload page', 'PATCH /api/auth/me persists JSONB preferences; ScanResultPanel defaults & banner match settings'],
    ['TC-USR-03', '/profile (Feedback Form)', 'Select category, 5-star rating, enter message, click Submit Feedback', 'POST /api/analyst/feedback returns 201; feedback appears in Analyst console'],
    ['TC-USR-04', '/browser-protection & /warning', 'Test risky URL interception -> click Return to Safety / Proceed', 'Logs BrowserProtectionEvent scoped to userId + creates audit log'],
    ['TC-USR-05', '/messaging-protection', 'Mark WhatsApp/Instagram alert as Mitigated or Dismissed', 'PATCH /api/messaging-alerts/[id] updates status & persists across reload'],
    ['TC-USR-06', 'Theme & Mobile Responsiveness', 'Switch Dark/Light Teal theme; inspect at 360px mobile & 1440px desktop', 'No horizontal overflow; crisp contrast in both themes across all pages'],
  ],
  [60, 115, 160, 170]
);

addSubSection('5.2 Security Analyst (SOC) Console Workflows');
addDynamicTable(
  ['Test ID', 'Page / Route', 'Action & Input', 'Expected Result (Persisted in Supabase)'],
  [
    ['TC-SOC-01', '/analyst/investigations/[id]', 'Change review status to Confirmed Threat / False Positive & append analyst note', 'PATCH /api/analyst/investigations/[id] saves status, notes & audit log'],
    ['TC-SOC-02', '/analyst/cases', 'Click Create Case -> enter title, Critical priority, linked scan IDs -> Create Case; add timeline note', 'POST /api/analyst/cases returns 201; new case renders & persists on reload'],
    ['TC-SOC-03', '/analyst/threat-intelligence', 'Add malicious domain IOC; change State Control dropdown Active -> Monitoring -> Deprecated', 'PATCH /api/analyst/threat-intel/[id] persists state; only "active" IOCs trigger scanner blocks'],
    ['TC-SOC-04', '/analyst/false-positives', 'Approve or Reject pending appeal with decision notes', 'Updates FP status & analystDecisionNotes in Supabase'],
    ['TC-SOC-05', '/analyst/feedback & /reports', 'Mark user feedback as Reviewed / Action Taken; export report', 'Status persists in public.feedback; metrics match live Supabase rows'],
  ],
  [60, 115, 160, 170]
);

addSubSection('5.3 System Administrator Console Workflows');
addDynamicTable(
  ['Test ID', 'Page / Route', 'Action & Input', 'Expected Result (Persisted in Supabase)'],
  [
    ['TC-ADM-01', '/admin/incidents', 'Click incident (INC-2026-104), change status to Mitigated, submit Remediation Update', 'PATCH /api/admin/incidents/[id] saves status, resolvedAt & timeline entry in Supabase'],
    ['TC-ADM-02', '/admin/users & [id]', 'Update user role/status; trigger admin password reset', 'Updates user in Supabase & records ADMIN_USER_UPDATED / ADMIN_PASSWORD_RESET audit log'],
    ['TC-ADM-03', '/admin/detection-rules', 'Toggle rule enabled/disabled or change severity', 'Persists rule state and updates live scanner matching behavior'],
    ['TC-ADM-04', '/admin/scanner-settings', 'Update highRiskThreshold, maxFileSizeMb, guestScanLimitPerHour, or Reset Defaults', 'PUT/DELETE /api/admin/scanner-settings enforces new limits immediately across scanners'],
    ['TC-ADM-05', '/admin/integrations', 'Click Test Connectivity on integration cards', 'Reports "connected" only when matching env API keys exist, else "needs_configuration"'],
    ['TC-ADM-06', '/admin/datasets & /backup-recovery', 'Import dataset -> delete dataset; trigger Create Backup Snapshot', 'Datasets persist; Backup stores logical PostgreSQL JSON snapshot + SHA-256 in public.backups'],
    ['TC-ADM-07', '/admin/audit-logs & /system-health', 'Filter audit logs by actor/status; verify system health telemetry', 'Real audit entries appear chronologically for logins, scans, settings & triage actions'],
  ],
  [60, 115, 160, 170]
);

// ============================================================================
// SECTION 6: VERCEL PRODUCTION DEPLOYMENT SIGN-OFF CHECKLIST
// ============================================================================
addSectionHeader('6. Vercel Release Sign-Off & Post-Deploy Checklist', 'Final verification protocol before and after promoting production-readiness-vercel');

addSubSection('6.1 Pre-Deployment Verification Gates');
addBullet('Git Hygiene', 'Confirm .env.local, data/, .next/, and node_modules/ are excluded via .gitignore and zero secrets exist in committed files.');
addBullet('Vercel Environment Variables', 'Set DATABASE_URL (Supabase Transaction Pooler :6543 + ?sslmode=require), CYBERSHIELD_JWT_SECRET (32+ chars), NEXT_PUBLIC_APP_URL, ENABLE_DEMO_MODE=false, plus optional email/threat-intel keys.');
addBullet('Database Readiness', 'Confirm schema_migrations contains 001_initial_schema and all 20 Supabase tables have RLS enabled.');
addBullet('Clean Production Build', 'pnpm run build completes with 0 TypeScript/bundle errors across all 68 routes and Middleware.');
doc.moveDown(0.5);

addSubSection('6.2 Post-Deployment Live Smoke Sign-Off');
addDynamicTable(
  ['Check', 'Verification Method', 'Pass Criterion', 'Sign-Off'],
  [
    ['1. API Health', 'Open https://<domain>/api/health', 'HTTP 200 & database.ok=true', '[   ] Pass'],
    ['2. Demo Lockdown', 'Open /auth/login & POST /api/auth/demo', 'No demo buttons visible; API returns 403', '[   ] Pass'],
    ['3. Role Logins & Cookies', 'Sign in as Admin, Analyst, User over HTTPS', 'cs_session has HttpOnly + Secure + SameSite=Lax', '[   ] Pass'],
    ['4. Data Isolation', 'Verify User A cannot see/delete User B scans', 'Strict per-user list & 403 on cross-access', '[   ] Pass'],
    ['5. Scanners & Persistence', 'Run URL, Email, File, QR, Video scans & reload', 'Results persist in Supabase & respect limits', '[   ] Pass'],
    ['6. New Phase 4 Workflows', 'Update Incident, Create Case, Toggle IOC, Save Prefs, Submit Feedback', 'All 5 persist cleanly after browser refresh', '[   ] Pass'],
    ['7. Security Headers', 'Inspect HTTP response headers on /', 'X-Frame-Options, nosniff, Referrer-Policy, HSTS set', '[   ] Pass'],
  ],
  [105, 175, 165, 60]
);

// Page footers across all content pages (disable bottom margin check while stamping footer)
const range = doc.bufferedPageRange();
const totalPages = range.count;
for (let i = 1; i < totalPages; i++) {
  doc.switchToPage(i);
  const prevBottom = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc.strokeColor(C_LINE).lineWidth(0.5).moveTo(LEFT_X, 795).lineTo(LEFT_X + CONTENT_WIDTH, 795).stroke();
  doc.font('Helvetica').fontSize(7.5).fillColor(C_TEXT_MUTED).text(
    'CyberShield — Complete Functional & Production Testing Plan (Supabase + Vercel)',
    LEFT_X,
    802,
    { width: 350, align: 'left', lineBreak: false }
  );
  doc.text(`Page ${i + 1} of ${totalPages}`, LEFT_X, 802, {
    width: CONTENT_WIDTH,
    align: 'right',
    lineBreak: false,
  });
  doc.page.margins.bottom = prevBottom;
}

doc.end();

writeStream.on('finish', () => {
  console.log(`Generated PDF successfully: ${outputPath}`);
});
writeStream.on('error', (err) => {
  console.error('Failed to write PDF:', err);
  process.exit(1);
});
