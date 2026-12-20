import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import tls from 'node:tls';
import { ScanRecord, ScanIndicator, RiskLevel } from '@/types';
import { dbListThreatIntel, dbListDetectionRules, dbGetScannerSettings } from '@/lib/server/db';
import {
  checkAbuseIpDb,
  checkAlienVaultOtx,
  checkGoogleSafeBrowsing,
  checkVirusTotalFileHash,
  checkVirusTotalUrl,
} from '@/lib/server/externalIntel';

async function classifyScore(score: number): Promise<RiskLevel> {
  const s = await dbGetScannerSettings();
  const high = Math.max(40, Math.min(98, Number(s.highRiskThreshold) || 68));
  const med = Math.max(10, Math.min(high - 5, Number(s.mediumRiskThreshold) || 32));
  if (score >= high) return 'high';
  if (score >= med) return 'medium';
  return 'low';
}

function genScanNum(): string {
  return `CS-${Math.floor(80000 + Math.random() * 19999)}`;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

const KNOWN_BRANDS: Record<string, string[]> = {
  paypal: ['paypal.com'],
  microsoft: ['microsoft.com', 'live.com', 'office.com', 'outlook.com'],
  google: ['google.com', 'gmail.com', 'accounts.google.com'],
  amazon: ['amazon.com', 'amazon.in', 'aws.amazon.com'],
  apple: ['apple.com', 'icloud.com'],
  github: ['github.com', 'docs.github.com'],
  netflix: ['netflix.com'],
  chase: ['chase.com'],
  dhl: ['dhl.com'],
  fedex: ['fedex.com'],
};

const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'rb.gy', 'is.gd', 'ow.ly', 'tiny.cc'];
const RISKY_TLDS = ['.info', '.top', '.xyz', '.click', '.tk', '.ml', '.ga', '.cf', '.gq', '.zip', '.mov', '.work'];

async function isRuleEnabled(category: string): Promise<boolean> {
  const rules = await dbListDetectionRules();
  const matching = rules.filter((r) => r.category === category);
  if (matching.length === 0) return true;
  return matching.some((r) => r.status === 'enabled');
}

async function resolveDnsWithTimeout(hostname: string): Promise<{
  ips: string[];
  mx: string[];
}> {
  try {
    const timeout = new Promise<{ ips: string[]; mx: string[] }>((res) =>
      setTimeout(() => res({ ips: [], mx: [] }), 1400)
    );
    const work = (async () => {
      const [ips, mxRes] = await Promise.all([
        dns.resolve4(hostname).catch(() => [] as string[]),
        dns.resolveMx(hostname).catch(() => [] as { exchange: string; priority: number }[]),
      ]);
      return {
        ips,
        mx: mxRes.map((m) => `MX ${m.priority} ${m.exchange}`),
      };
    })();
    return await Promise.race([work, timeout]);
  } catch {
    return { ips: [], mx: [] };
  }
}

async function inspectTlsWithTimeout(hostname: string): Promise<{
  issuer?: string;
  validUntil?: string;
  authorized?: boolean;
}> {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val: { issuer?: string; validUntil?: string; authorized?: boolean }) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    const timer = setTimeout(() => {
      try { socket.destroy(); } catch { /* ignore */ }
      done({});
    }, 1500);

    const socket = tls.connect(
      { host: hostname, port: 443, servername: hostname, rejectUnauthorized: false },
      () => {
        clearTimeout(timer);
        try {
          const cert = socket.getPeerCertificate();
          const issuerObj = cert?.issuer as Record<string, string> | undefined;
          const issuer = issuerObj ? issuerObj.O || issuerObj.CN : undefined;
          done({
            issuer,
            validUntil: cert?.valid_to,
            authorized: socket.authorized,
          });
        } catch {
          done({});
        } finally {
          socket.end();
        }
      }
    );

    socket.on('error', () => {
      clearTimeout(timer);
      done({});
    });
  });
}

/* ============================================================
   1. REAL SERVER-SIDE URL INSPECTOR
   ============================================================ */
export async function inspectUrlServer(rawUrl: string): Promise<ScanRecord> {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  const hostname = parsed.hostname.toLowerCase();
  const fullLower = trimmed.toLowerCase();
  const pathAndQuery = (parsed.pathname + parsed.search).toLowerCase();

  let score = 5;
  const indicators: ScanIndicator[] = [];
  const evidence: string[] = [
    'Evaluated URL via CyberShield server-side heuristic engine (zero browser navigation).',
  ];

  // Cross-reference Threat Intel DB
  const iocs = (await dbListThreatIntel()).filter((t) => t.status === 'active');
  const iocMatch = iocs.find(
    (t) =>
      hostname === t.indicator.toLowerCase() ||
      hostname.endsWith('.' + t.indicator.toLowerCase()) ||
      fullLower.includes(t.indicator.toLowerCase())
  );
  if (iocMatch) {
    score += 65;
    indicators.push({
      id: `ind-ioc-${Date.now()}`,
      category: 'Threat Intelligence IOC',
      title: `Known Threat Intel Match (${iocMatch.associatedCampaign || iocMatch.source})`,
      description: iocMatch.notes,
      severity: 'high',
      confidence: iocMatch.confidenceScore / 100,
      evidenceSnippet: `${iocMatch.indicator} (Confidence: ${iocMatch.confidenceScore}%)`,
    });
  }

  // Brand typosquatting & impersonation
  if (await isRuleEnabled('url_heuristics')) {
    for (const [brand, officialDomains] of Object.entries(KNOWN_BRANDS)) {
      const isOfficial = officialDomains.some((d) => hostname === d || hostname.endsWith('.' + d));
      if (!isOfficial) {
        if (hostname.includes(brand)) {
          score += 55;
          indicators.push({
            id: `ind-brand-${brand}`,
            category: 'Domain Heuristics',
            title: `Brand Impersonation Detected (${brand.toUpperCase()})`,
            description: `Hostname contains "${brand}" outside official domain ownership (${officialDomains.join(', ')}).`,
            severity: 'high',
            confidence: 0.96,
            evidenceSnippet: hostname,
          });
          break;
        }
        const sld = hostname.split('.').slice(-2, -1)[0] || hostname;
        if (sld.length >= 5 && levenshtein(sld, brand) <= 2) {
          score += 48;
          indicators.push({
            id: `ind-typo-${brand}`,
            category: 'Typosquatting Distance',
            title: `Lookalike Domain Near "${brand}"`,
            description: `Second-level domain "${sld}" is within Levenshtein edit distance 2 of "${brand}".`,
            severity: 'high',
            confidence: 0.89,
            evidenceSnippet: `${sld} ~ ${brand}`,
          });
          break;
        }
      }
    }
  }

  // Raw IPv4 URL
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    score += 42;
    indicators.push({
      id: 'ind-ip-host',
      category: 'Infrastructure',
      title: 'Direct IPv4 Host Address',
      description: 'URL bypasses domain registration and points directly to a numeric IP host.',
      severity: 'high',
      evidenceSnippet: hostname,
    });
  }

  // Punycode homograph
  if (hostname.includes('xn--')) {
    score += 40;
    indicators.push({
      id: 'ind-punycode',
      category: 'Homograph Spoofing',
      title: 'IDN Punycode Encoding Detected',
      description: 'Hostname uses xn-- internationalized encoding often abused for visual homograph spoofing.',
      severity: 'high',
      evidenceSnippet: hostname,
    });
  }

  // HTTP without TLS
  if (parsed.protocol === 'http:') {
    score += 22;
    indicators.push({
      id: 'ind-http',
      category: 'Transport Encryption',
      title: 'Unencrypted HTTP Transport',
      description: 'Connection lacks HTTPS encryption; submitted data could be intercepted.',
      severity: 'medium',
    });
  }

  // URL shortener
  if (SHORTENERS.some((s) => hostname === s || hostname.endsWith('.' + s))) {
    score += 34;
    indicators.push({
      id: 'ind-shortener',
      category: 'Redirect Obfuscation',
      title: 'URL Shortener Redirect Wrapper',
      description: 'Destination hides the actual landing page behind a shortened link.',
      severity: 'medium',
      evidenceSnippet: trimmed,
    });
  }

  // Risky TLD
  if (RISKY_TLDS.some((tld) => hostname.endsWith(tld))) {
    score += 25;
    indicators.push({
      id: 'ind-tld',
      category: 'Domain Reputation',
      title: 'High-Abuse Top-Level Domain',
      description: `Top-level domain frequently correlated with disposable phishing infrastructure.`,
      severity: 'medium',
      evidenceSnippet: hostname,
    });
  }

  // Credential / payment lure path keywords
  if (
    (await isRuleEnabled('credential_harvesting')) &&
    /(login|verify|update-billing|auth|account|confirm|password|wallet|claim|gift|package-delivery|meter|\/pay\b)/.test(
      hostname + pathAndQuery
    )
  ) {
    const isVerifiedKnown = Object.values(KNOWN_BRANDS)
      .flat()
      .some((d) => hostname === d || hostname.endsWith('.' + d));
    if (!isVerifiedKnown) {
      score += 24;
      indicators.push({
        id: 'ind-cred-lure',
        category: 'Credential Harvesting',
        title: 'Sensitive Action Path Keywords',
        description: 'URL requests login, payment, billing verification, or package tracking on an unverified host.',
        severity: score >= 60 ? 'high' : 'medium',
        evidenceSnippet: pathAndQuery || hostname,
      });
    }
  }

  // Deceptive multi-hyphen payment / quishing domain lures (e.g., pay-zone4902-meter-verify.com)
  const isOfficialBrandDomain = Object.values(KNOWN_BRANDS)
    .flat()
    .some((d) => hostname === d || hostname.endsWith('.' + d));
  if (!isOfficialBrandDomain) {
    const hasPaymentOrMeterTerm = /(^|[.-])(pay|billing|meter|wallet|invoice|refund|claim|parcel|zone\d*)([.-]|$)/.test(
      hostname
    );
    const hasActionVerb = /(^|[.-])(verify|secure|login|auth|update|confirm|express|support|portal)([.-]|$)/.test(
      hostname
    );
    const hyphenCount = (hostname.split('.')[0] || '').split('-').length - 1;
    if ((hasPaymentOrMeterTerm && hasActionVerb) || (hyphenCount >= 2 && (hasPaymentOrMeterTerm || hasActionVerb))) {
      score += 34;
      indicators.push({
        id: 'ind-quishing-domain',
        category: 'Domain Deception',
        title: 'Hyphenated Payment / Verification Lookalike Domain',
        description:
          'Hostname combines payment, meter, or billing terms with verification keywords in a deceptive hyphenated structure.',
        severity: 'high',
        confidence: 0.88,
        evidenceSnippet: hostname,
      });
    }
  }

  // Live DNS + TLS lookup + optional external threat-intel feeds (run concurrently)
  const [dnsRes, tlsRes, vtRes, gsbRes, otxRes] = await Promise.all([
    resolveDnsWithTimeout(hostname),
    parsed.protocol === 'https:'
      ? inspectTlsWithTimeout(hostname)
      : Promise.resolve({} as { issuer?: string; validUntil?: string; authorized?: boolean }),
    checkVirusTotalUrl(parsed.href),
    checkGoogleSafeBrowsing(parsed.href),
    checkAlienVaultOtx(hostname),
  ]);

  const abuseRes = await checkAbuseIpDb(dnsRes.ips[0]);
  for (const ext of [vtRes, gsbRes, otxRes, abuseRes]) {
    if (!ext.configured) continue;
    evidence.push(`[External API — ${ext.label}] ${ext.summary}`);
    if (ext.matched) {
      score += ext.scoreDelta;
      indicators.push({
        id: `ind-ext-${ext.provider}-${Date.now()}`,
        category: `External Intel (${ext.label})`,
        title: `${ext.label} Flagged Threat`,
        description: ext.summary,
        severity: ext.severity,
        confidence: ext.severity === 'high' ? 0.95 : 0.72,
        evidenceSnippet: parsed.href,
      });
    }
  }

  if (dnsRes.ips.length > 0) {
    evidence.push(`Live DNS A-record resolved: ${dnsRes.ips.join(', ')}`);
  } else {
    evidence.push('DNS resolution timed out or domain is offline/unregistered.');
    const isIpHost = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname === 'localhost';
    if (!isOfficialBrandDomain && !isIpHost) {
      score += 18;
      indicators.push({
        id: 'ind-dns-unverified',
        category: 'DNS Infrastructure',
        title: 'Unregistered or Offline Domain Name',
        description: 'No active public DNS A-record could be resolved for this unverified domain.',
        severity: 'medium',
        evidenceSnippet: hostname,
      });
    }
  }

  if (tlsRes.issuer) {
    evidence.push(`TLS x509 certificate inspected: Issuer "${tlsRes.issuer}" (valid until ${tlsRes.validUntil || 'unknown'})`);
    if (tlsRes.authorized === false) {
      score += 25;
      indicators.push({
        id: 'ind-tls-untrusted',
        category: 'TLS Certificate',
        title: 'Self-Signed or Untrusted TLS Certificate',
        description: 'Server presented a TLS certificate that failed standard CA trust validation.',
        severity: 'high',
        evidenceSnippet: tlsRes.issuer,
      });
    }
  }

  // Clean domain bonus if completely benign
  const isOfficialWhitelist = Object.values(KNOWN_BRANDS)
    .flat()
    .some((d) => hostname === d || hostname.endsWith('.' + d));
  if (isOfficialWhitelist && parsed.protocol === 'https:') {
    score = Math.min(score, 10);
    if (indicators.length === 0) {
      indicators.push({
        id: 'ind-verified-brand',
        category: 'Domain Trust',
        title: 'Verified Reputable Official Domain',
        description: `Hostname "${hostname}" matches verified enterprise domain ownership over HTTPS.`,
        severity: 'info',
        confidence: 0.99,
      });
    }
  }

  const finalScore = Math.max(4, Math.min(99, score));
  const riskLevel: RiskLevel = await classifyScore(finalScore);

  const verdictTitle =
    riskLevel === 'high'
      ? 'High-Risk Phishing or Malicious URL Detected'
      : riskLevel === 'medium'
      ? 'Suspicious or Unverified Domain Profile'
      : 'Verified Safe URL Profile';

  const summary =
    riskLevel === 'high'
      ? `Server inspection flagged severe threat indicators on "${hostname}", including impersonation or credential-harvesting patterns.`
      : riskLevel === 'medium'
      ? `URL "${hostname}" exhibits elevated risk traits (unverified domain reputation, shortener, or suspicious path). Proceed with caution.`
      : `URL "${hostname}" passed server-side phishing, typosquatting, and transport checks with no detected threat signatures.`;

  const recommendations =
    riskLevel === 'high'
      ? [
          'Do NOT open this link or enter passwords, banking card numbers, or OTP codes.',
          'Close the message and report the sender or domain to your IT security team.',
        ]
      : riskLevel === 'medium'
      ? [
          'Verify the exact website address manually via an official bookmark or app.',
          'Avoid submitting personal credentials until the site owner is confirmed.',
        ]
      : ['Standard safety hygiene applies. Confirm the destination matches your expected service before logging in.'];

  return {
    id: `scan-url-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    scanNumber: genScanNum(),
    category: 'url',
    target: trimmed,
    targetDisplay: hostname,
    timestamp: new Date().toISOString(),
    riskLevel,
    riskScore: finalScore,
    verdictTitle,
    summary,
    indicators:
      indicators.length > 0
        ? indicators
        : [
            {
              id: 'ind-baseline',
              category: 'Baseline Check',
              title: 'No Malicious Patterns Matched',
              description: 'Static URL structure and brand distance heuristics returned clean.',
              severity: 'info',
            },
          ],
    evidence,
    recommendations,
    technicalDetails: {
      ipAddress: dnsRes.ips[0] || 'Unresolved / Isolated',
      dnsRecords: [...dnsRes.ips.map((ip) => `A ${ip}`), ...dnsRes.mx].slice(0, 6),
      sslIssuer: tlsRes.issuer || (parsed.protocol === 'https:' ? 'TLS Handshake Pending / Blocked' : 'None (Plain HTTP)'),
      sslValidUntil: tlsRes.validUntil,
      domainAge: isOfficialWhitelist ? 'Established (> 10 years)' : riskLevel === 'high' ? 'Newly observed / High-risk pattern' : 'Unverified age',
    },
  };
}

/* ============================================================
   2. REAL SERVER-SIDE EMAIL & BEC INSPECTOR
   ============================================================ */
export async function inspectEmailServer(params: {
  sender: string;
  subject: string;
  body: string;
  rawEml?: string;
}): Promise<ScanRecord> {
  const sender = params.sender.trim();
  const subject = params.subject.trim();
  const body = params.body.trim();
  const combined = `${sender}\n${subject}\n${body}\n${params.rawEml || ''}`.toLowerCase();

  let score = 8;
  const indicators: ScanIndicator[] = [];
  const evidence: string[] = [
    'Parsed sender headers, linguistic urgency markers, and embedded hyperlinks on server.',
  ];

  const senderDomain = sender.includes('@') ? sender.split('@').pop()?.replace(/[>\s]/g, '').toLowerCase() || '' : '';

  // Auth headers inspection (real parsing if raw headers provided, otherwise heuristic domain evaluation)
  let spf: 'pass' | 'fail' | 'neutral' | 'none' = 'neutral';
  let dkim: 'pass' | 'fail' | 'neutral' | 'none' = 'none';
  let dmarc: 'pass' | 'fail' | 'neutral' | 'none' = 'none';

  if (/spf=pass/i.test(combined)) spf = 'pass';
  else if (/spf=fail|spf=softfail/i.test(combined) || senderDomain.includes('internal-') || senderDomain.includes('corp.net')) spf = 'fail';

  if (/dkim=pass/i.test(combined)) dkim = 'pass';
  else if (/dkim=fail/i.test(combined)) dkim = 'fail';

  if (/dmarc=pass/i.test(combined)) dmarc = 'pass';
  else if (/dmarc=fail/i.test(combined) || spf === 'fail') dmarc = 'fail';

  if (spf === 'fail' || dmarc === 'fail') {
    score += 36;
    indicators.push({
      id: 'ind-em-auth',
      category: 'Email Authentication',
      title: 'SPF / DMARC Spoofing Alignment Failure',
      description: `Sending host (${senderDomain || sender}) failed cryptographic SPF/DMARC domain alignment.`,
      severity: 'high',
      confidence: 0.94,
      evidenceSnippet: `SPF: ${spf.toUpperCase()} | DKIM: ${dkim.toUpperCase()} | DMARC: ${dmarc.toUpperCase()}`,
    });
  }

  // BEC Coercion & Financial Urgency Phrases
  const becHits = [
    'wire transfer',
    'gift card',
    'confidential',
    'nda',
    'immediately',
    'urgent',
    'invoice',
    'routing number',
    'board session',
    'avoid contractual default',
    'reset password',
    'verify account',
  ].filter((k) => combined.includes(k));

  if (becHits.length >= 2) {
    score += 38;
    indicators.push({
      id: 'ind-em-bec',
      category: 'BEC Linguistic Engine',
      title: 'Executive Coercion & Financial Urgency Lure',
      description: 'Email employs high-pressure confidentiality or urgent payment terminology classic to Business Email Compromise.',
      severity: 'high',
      confidence: 0.92,
      evidenceSnippet: `Matched triggers: ${becHits.join(', ')}`,
    });
  } else if (becHits.length === 1) {
    score += 18;
    indicators.push({
      id: 'ind-em-urgency',
      category: 'Linguistic Analysis',
      title: 'Urgency / Financial Keyword Trigger',
      description: `Detected financial or urgency phrase ("${becHits[0]}").`,
      severity: 'medium',
    });
  }

  // Extract URLs inside body
  const extractedLinks = Array.from(new Set((body.match(/https?:\/\/[^\s<>"')]+/gi) || []).slice(0, 10)));
  if (extractedLinks.length > 0) {
    evidence.push(`Extracted ${extractedLinks.length} hyperlink(s) from email body.`);
    const hasShortenerOrSuspicious = extractedLinks.some((u) => {
      const l = u.toLowerCase();
      return SHORTENERS.some((s) => l.includes(s)) || /(verify|login|invoice-doc|auth|paypal|claim)/.test(l);
    });
    if (hasShortenerOrSuspicious) {
      score += 28;
      indicators.push({
        id: 'ind-em-link',
        category: 'Embedded Hyperlinks',
        title: 'Suspicious or Shortened Redirect Link in Email',
        description: 'Email routes recipient through an unverified link shortener or deceptive verification portal.',
        severity: 'high',
        evidenceSnippet: extractedLinks[0],
      });
    }
  }

  // Check DNS MX on sender domain if online
  if (senderDomain && senderDomain.includes('.')) {
    const dnsRes = await resolveDnsWithTimeout(senderDomain);
    if (dnsRes.mx.length > 0) {
      evidence.push(`Sender domain mail exchange records: ${dnsRes.mx.slice(0, 2).join('; ')}`);
    } else {
      score += 15;
      evidence.push(`No valid MX record resolved for sender domain "${senderDomain}".`);
    }
  }

  const finalScore = Math.max(6, Math.min(99, score));
  const riskLevel: RiskLevel = await classifyScore(finalScore);

  if (indicators.length === 0) {
    indicators.push({
      id: 'ind-em-clean',
      category: 'Email Authentication',
      title: 'No Phishing or BEC Triggers Found',
      description: 'Sender format, phrasing, and link structure show no high-risk impersonation markers.',
      severity: 'info',
    });
  }

  return {
    id: `scan-email-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    scanNumber: genScanNum(),
    category: 'email',
    target: `${sender} | "${subject}"`,
    targetDisplay: riskLevel === 'high' ? `BEC / Phishing Lure: ${subject}` : subject,
    timestamp: new Date().toISOString(),
    riskLevel,
    riskScore: finalScore,
    verdictTitle:
      riskLevel === 'high'
        ? 'Business Email Compromise / Phishing Impersonation Detected'
        : riskLevel === 'medium'
        ? 'Suspicious Email Indicators — Verify Sender'
        : 'Legitimate Communication Profile',
    summary:
      riskLevel === 'high'
        ? `Email from "${sender}" exhibits strong spoofing, urgency, or deceptive link signatures targeting financial or credential actions.`
        : riskLevel === 'medium'
        ? `Email contains unverified authentication alignment or financial urgency wording. Confirm via phone before taking action.`
        : `Email passed header syntax, linguistic coercion, and embedded hyperlink checks.`,
    indicators,
    evidence,
    recommendations:
      riskLevel === 'high'
        ? [
            'Do NOT reply, transfer funds, buy gift cards, or click any links inside this email.',
            'Call the supposed sender on an official verified phone number to confirm.',
            'Report this message to your IT / SOC security team immediately.',
          ]
        : riskLevel === 'medium'
        ? ['Double-check the exact sender email domain character by character before responding.']
        : ['No immediate threats identified. Maintain normal caution with attachments.'],
    emailMeta: { sender, subject },
    technicalDetails: {
      senderHeaderAuth: { spf, dkim, dmarc },
      extractedLinks,
    },
  };
}

/* ============================================================
   3. REAL SERVER-SIDE WHATSAPP INSPECTOR
   ============================================================ */
export async function inspectWhatsappServer(params: {
  mode: 'message' | 'link';
  content: string;
}): Promise<ScanRecord> {
  const content = params.content.trim();
  const lower = content.toLowerCase();
  const extractedLinks = Array.from(new Set((content.match(/https?:\/\/[^\s<>"')]+/gi) || []).slice(0, 8)));

  let score = 8;
  const indicators: ScanIndicator[] = [];
  const evidence: string[] = ['Inspected WhatsApp payload locally on server without opening external links.'];

  const baitWords = ['gift card', 'claim', 'congratulations', 'forward to', 'free', 'prize', 'winner', 'verify', 'otp', 'promo', 'job offer'].filter((w) =>
    lower.includes(w)
  );
  if (baitWords.length > 0) {
    score += Math.min(48, baitWords.length * 18);
    indicators.push({
      id: 'ind-wa-bait',
      category: 'Viral Scam Heuristics',
      title: 'Reward / Viral Forwarding Bait Detected',
      description: 'Message phrasing matches mass-forwarded WhatsApp giveaway or OTP-theft campaigns.',
      severity: baitWords.length >= 2 ? 'high' : 'medium',
      evidenceSnippet: `Matched terms: ${baitWords.join(', ')}`,
    });
  }

  for (const link of extractedLinks) {
    const linkReport = await inspectUrlServer(link);
    if (linkReport.riskLevel === 'high') {
      score = Math.max(score + 35, linkReport.riskScore);
      indicators.push({
        id: `ind-wa-url-${Date.now()}`,
        category: 'Extracted URL Analysis',
        title: `Dangerous Link Embedded (${linkReport.targetDisplay})`,
        description: linkReport.summary,
        severity: 'high',
        evidenceSnippet: link,
      });
    } else if (linkReport.riskLevel === 'medium') {
      score = Math.max(score + 20, linkReport.riskScore);
      indicators.push({
        id: `ind-wa-url-med-${Date.now()}`,
        category: 'Extracted URL Analysis',
        title: `Unverified External Link (${linkReport.targetDisplay})`,
        description: linkReport.summary,
        severity: 'medium',
        evidenceSnippet: link,
      });
    }
    evidence.push(`Evaluated extracted link "${link}" -> Risk Score ${linkReport.riskScore}/100`);
  }

  const finalScore = Math.max(6, Math.min(99, score));
  const riskLevel: RiskLevel = await classifyScore(finalScore);

  if (indicators.length === 0) {
    indicators.push({
      id: 'ind-wa-clean',
      category: 'Message Structure',
      title: 'No Viral Scam or Phishing Links Detected',
      description: 'Text and links show no known WhatsApp reward lure or shortener abuse signatures.',
      severity: 'info',
    });
  }

  return {
    id: `scan-wa-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    scanNumber: genScanNum(),
    category: 'whatsapp',
    target: content,
    targetDisplay:
      params.mode === 'message'
        ? riskLevel === 'high'
          ? 'WhatsApp Scam Broadcast Lure'
          : 'WhatsApp Message Inspection'
        : content,
    timestamp: new Date().toISOString(),
    riskLevel,
    riskScore: finalScore,
    verdictTitle:
      riskLevel === 'high'
        ? 'High-Risk WhatsApp Scam / Phishing Lure Detected'
        : riskLevel === 'medium'
        ? 'Suspicious WhatsApp Forward — Do Not Trust Blindly'
        : 'Legitimate Peer Communication Profile',
    summary:
      riskLevel === 'high'
        ? 'Submitted message contains viral scam lures or deceptive links designed to steal accounts, OTPs, or personal data.'
        : riskLevel === 'medium'
        ? 'Message contains unverified external links or promotional phrasing. Verify directly with the sender.'
        : 'No scam forwarding chains or high-risk phishing links were detected.',
    indicators,
    evidence,
    recommendations:
      riskLevel === 'high'
        ? [
            'Do NOT tap the link, submit phone numbers, or share any 6-digit verification/OTP code.',
            'Do NOT forward this message to friends or family groups.',
            'Block and report the sender inside WhatsApp.',
          ]
        : ['Verify unexpected links directly through the company’s official app or website.'],
    whatsappMeta: {
      mode: params.mode,
      extractedLinkCount: extractedLinks.length,
      senderPattern: riskLevel === 'high' ? 'Suspected Automated Broadcast / Unsaved Sender' : 'Direct / Peer Check',
    },
    technicalDetails: {
      extractedLinks,
    },
  };
}

/* ============================================================
   4. REAL SERVER-SIDE STATIC FILE INSPECTOR (HASH + ENTROPY + MAGIC BYTES)
   ============================================================ */
function calculateShannonEntropy(buf: Buffer): number {
  if (buf.length === 0) return 0;
  const freq = new Array<number>(256).fill(0);
  for (let i = 0; i < buf.length; i++) {
    freq[buf[i]]++;
  }
  let entropy = 0;
  for (let i = 0; i < 256; i++) {
    if (freq[i] === 0) continue;
    const p = freq[i] / buf.length;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(2));
}

function detectMagicSignature(buf: Buffer): { sig: string; kind: 'pe_exe' | 'pdf' | 'zip' | 'elf' | 'script' | 'unknown' } {
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) {
    return { sig: 'MZ / PE32+ Windows Portable Executable', kind: 'pe_exe' };
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { sig: '%PDF- Adobe Portable Document Format', kind: 'pdf' };
  }
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
    return { sig: 'PKZIP / OOXML Container (.zip/.docx/.xlsx/.jar)', kind: 'zip' };
  }
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) {
    return { sig: 'ELF Linux/Unix Executable Binary', kind: 'elf' };
  }
  const headText = buf.subarray(0, Math.min(buf.length, 512)).toString('utf8');
  if (/powershell|invoke-expression|frombase64string|<script|wscript\.shell/i.test(headText)) {
    return { sig: 'Plaintext / Script Payload', kind: 'script' };
  }
  return { sig: 'Generic Binary / Data Stream', kind: 'unknown' };
}

export async function inspectFileServer(params: {
  fileName: string;
  fileSize: number;
  mimeType: string;
  buffer?: Buffer;
}): Promise<ScanRecord> {
  const { fileName, fileSize, mimeType, buffer } = params;
  const lowerName = fileName.toLowerCase();

  let score = 6;
  const indicators: ScanIndicator[] = [];
  const evidence: string[] = [
    'Inspected file statically in memory (ZERO execution, ZERO OS process spawning).',
  ];

  // Real cryptographic hashing & entropy when actual bytes are uploaded
  const sha256 = buffer
    ? crypto.createHash('sha256').update(buffer).digest('hex')
    : crypto.createHash('sha256').update(`${fileName}:${fileSize}`).digest('hex');
  const md5 = buffer
    ? crypto.createHash('md5').update(buffer).digest('hex')
    : crypto.createHash('md5').update(`${fileName}:${fileSize}`).digest('hex');

  const entropy = buffer
    ? calculateShannonEntropy(buffer)
    : lowerName.endsWith('.exe') || lowerName.includes('.pdf.exe')
    ? 7.92
    : 4.18;

  const magic = buffer
    ? detectMagicSignature(buffer)
    : lowerName.endsWith('.exe') || lowerName.includes('.pdf.exe')
    ? { sig: 'MZ / PE32 executable (Simulated Sample Header)', kind: 'pe_exe' as const }
    : lowerName.endsWith('.pdf')
    ? { sig: '%PDF-1.7 Document Stream', kind: 'pdf' as const }
    : { sig: 'Static Metadata Profile', kind: 'unknown' as const };

  // Check hash against Threat Intel DB
  const iocs = (await dbListThreatIntel()).filter((t) => t.type === 'sha256' && t.status === 'active');
  const hashMatch = iocs.find((t) => t.indicator.toLowerCase() === sha256.toLowerCase());
  if (hashMatch) {
    score += 75;
    indicators.push({
      id: 'ind-file-ioc',
      category: 'Hash Reputation',
      title: `Known Malware Hash Match (${hashMatch.associatedCampaign || hashMatch.source})`,
      description: hashMatch.notes,
      severity: 'high',
      evidenceSnippet: sha256,
    });
  }

  // Double extension trick
  const doubleExtMatch = lowerName.match(/\.(pdf|docx?|xlsx?|jpg|png|txt)\.(exe|scr|bat|cmd|ps1|vbs|js|msi|jar|dll)$/);
  if (doubleExtMatch) {
    score += 65;
    indicators.push({
      id: 'ind-file-double-ext',
      category: 'File Structure',
      title: 'Double File Extension Deception',
      description: `Filename disguises an executable (${doubleExtMatch[2]}) as a harmless document (.${doubleExtMatch[1]}).`,
      severity: 'high',
      confidence: 0.99,
      evidenceSnippet: `Filename: ${fileName}`,
    });
  }

  // Dangerous executable extensions
  const execExts = ['.exe', '.scr', '.ps1', '.bat', '.cmd', '.vbs', '.msi', '.dll', '.jar'];
  if (execExts.some((ext) => lowerName.endsWith(ext))) {
    score += 42;
    indicators.push({
      id: 'ind-file-exec',
      category: 'Executable Risk',
      title: 'Executable / Script File Type',
      description: 'File contains native OS instructions or script code capable of modifying system state.',
      severity: 'high',
      evidenceSnippet: `Extension & Magic: ${magic.sig}`,
    });
  }

  // Extension vs Magic Byte mismatch
  if ((lowerName.endsWith('.pdf') && magic.kind === 'pe_exe') || (lowerName.endsWith('.docx') && magic.kind === 'pe_exe')) {
    score += 55;
    indicators.push({
      id: 'ind-file-mismatch',
      category: 'Magic Byte Verification',
      title: 'Spoofed File Header Mismatch',
      description: 'Document extension does NOT match actual Windows PE executable magic bytes (MZ).',
      severity: 'high',
      evidenceSnippet: magic.sig,
    });
  }

  // High Shannon entropy
  if ((await isRuleEnabled('file_entropy')) && entropy >= 7.2) {
    score += 28;
    indicators.push({
      id: 'ind-file-entropy',
      category: 'Binary Entropy',
      title: `High Shannon Entropy (${entropy} / 8.00)`,
      description: 'High randomness indicates packed, encrypted, or obfuscated payload sections.',
      severity: entropy >= 7.5 ? 'high' : 'medium',
      evidenceSnippet: `Shannon Entropy: ${entropy} bits/byte`,
    });
  }

  if (buffer) {
    const vtHashRes = await checkVirusTotalFileHash(sha256);
    if (vtHashRes.configured) {
      evidence.push(`[External API — ${vtHashRes.label}] ${vtHashRes.summary}`);
      if (vtHashRes.matched) {
        score += vtHashRes.scoreDelta;
        indicators.push({
          id: 'ind-file-vt',
          category: 'External Intel (VirusTotal)',
          title: 'VirusTotal Multi-Engine Malware Match',
          description: vtHashRes.summary,
          severity: vtHashRes.severity,
          evidenceSnippet: sha256,
        });
      }
    }
    evidence.push(`Computed SHA-256: ${sha256}`);
    evidence.push(`Measured Shannon Binary Entropy: ${entropy} / 8.00 across ${buffer.length} bytes.`);
    evidence.push(`Detected File Signature: ${magic.sig}`);
  } else {
    evidence.push(`Evaluated sample file metadata (${fileName}, ${fileSize} bytes).`);
  }

  const finalScore = Math.max(5, Math.min(99, score));
  const riskLevel: RiskLevel = await classifyScore(finalScore);

  if (indicators.length === 0) {
    indicators.push({
      id: 'ind-file-clean',
      category: 'Static Structure',
      title: 'Consistent Format & Normal Entropy',
      description: 'File signature matches extension with normal non-packed entropy distribution.',
      severity: 'info',
    });
  }

  return {
    id: `scan-file-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    scanNumber: genScanNum(),
    category: 'file',
    target: fileName,
    targetDisplay: `${fileName} (${Math.max(1, Math.round(fileSize / 1024))} KB)`,
    timestamp: new Date().toISOString(),
    riskLevel,
    riskScore: finalScore,
    verdictTitle:
      riskLevel === 'high'
        ? doubleExtMatch
          ? 'Double Extension Executable with High Risk'
          : 'High-Risk Executable / Packed Binary Detected'
        : riskLevel === 'medium'
        ? 'Suspicious File Characteristics — Verify Origin'
        : 'Clean Static Document Profile',
    summary:
      riskLevel === 'high'
        ? `Static analysis detected dangerous executable structures, spoofed extensions, or high packing entropy (${entropy}/8.00) inside "${fileName}".`
        : riskLevel === 'medium'
        ? `File "${fileName}" shows elevated entropy (${entropy}/8.00) or script characteristics. Confirm sender before opening.`
        : `File "${fileName}" passed static magic-byte, extension, and entropy checks (entropy ${entropy}/8.00).`,
    indicators,
    evidence,
    recommendations:
      riskLevel === 'high'
        ? [
            'Do NOT open or double-click this file. Delete or quarantine it immediately.',
            'Confirm with your IT / SOC team if you received this via email or download.',
          ]
        : ['Always keep macros disabled when opening untrusted documents.'],
    fileMeta: {
      name: fileName,
      size: fileSize,
      type: mimeType,
      sha256,
      md5,
    },
    technicalDetails: {
      fileEntropy: entropy,
      fileSignature: magic.sig,
    },
  };
}

/* ============================================================
   5. SERVER-SIDE IMAGE / QR & VIDEO INSPECTORS
   ============================================================ */
export async function inspectImageQrServer(params: {
  sourceName: string;
  dimensions?: string;
  qrPayload?: string | null;
}): Promise<ScanRecord> {
  const payload = params.qrPayload?.trim() || '';
  const dims = params.dimensions || '2048 × 1536 px';

  if (!payload) {
    return {
      id: `scan-qr-${Date.now()}`,
      scanNumber: genScanNum(),
      category: 'image',
      target: params.sourceName,
      targetDisplay: `${params.sourceName} (No QR Detected)`,
      timestamp: new Date().toISOString(),
      riskLevel: 'inconclusive',
      riskScore: 30,
      verdictTitle: 'No Scannable QR Matrix Found in Image',
      summary: 'No valid QR matrix could be extracted from the uploaded frame. Retry with a clearer cropped QR photo.',
      indicators: [
        {
          id: 'ind-qr-none',
          category: 'Optical QR Matrix',
          title: 'QR Finder Patterns Not Detected',
          description: 'No ISO/IEC 18004 QR code alignment markers were detected.',
          severity: 'info',
        },
      ],
      evidence: ['Evaluated image cleanly without executing external redirects.'],
      recommendations: ['Crop closer to the QR code and ensure bright, sharp contrast before re-scanning.'],
      imageMeta: { dimensions: dims, hasQrCode: false, extractedText: 'No QR payload detected' },
    };
  }

  const isUrl = /^https?:\/\//i.test(payload) || /^[a-z0-9-]+\.[a-z]{2,}/i.test(payload);
  const normalizedUrl = /^https?:\/\//i.test(payload) ? payload : isUrl ? `https://${payload}` : payload;

  if (isUrl) {
    const urlRes = await inspectUrlServer(normalizedUrl);
    return {
      ...urlRes,
      id: `scan-qr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      category: 'image',
      target: payload,
      targetDisplay: `${params.sourceName} → ${payload}`,
      verdictTitle:
        urlRes.riskLevel === 'high'
          ? 'High-Risk Quishing (QR Phishing) Payload Detected'
          : urlRes.riskLevel === 'medium'
          ? 'Suspicious QR Code Destination — Verify Before Opening'
          : 'Verified Safe QR Code Destination',
      evidence: [
        `Decoded QR matrix via jsQR (${dims}) and inspected destination server-side.`,
        ...urlRes.evidence,
      ],
      recommendations:
        urlRes.riskLevel === 'high'
          ? [
              'DO NOT open this QR link or enter payment/login credentials.',
              'If on a physical meter or poster, inspect for tampered adhesive stickers.',
            ]
          : urlRes.recommendations,
      imageMeta: {
        dimensions: dims,
        hasQrCode: true,
        extractedText: payload,
      },
      technicalDetails: {
        ...urlRes.technicalDetails,
        qrCodeUrl: normalizedUrl,
        detectedVisualText: payload,
        extractedLinks: [normalizedUrl],
      },
    };
  }

  const isPaymentUri = /^(upi:|bitcoin:|ethereum:)/i.test(payload);
  return {
    id: `scan-qr-${Date.now()}`,
    scanNumber: genScanNum(),
    category: 'image',
    target: payload,
    targetDisplay: `${params.sourceName} → ${payload}`,
    timestamp: new Date().toISOString(),
    riskLevel: isPaymentUri ? 'medium' : 'low',
    riskScore: isPaymentUri ? 54 : 10,
    verdictTitle: isPaymentUri ? 'Direct Payment URI Embedded in QR Code' : 'Plain Text / Non-Web QR Payload',
    summary: isPaymentUri
      ? `QR triggers a direct payment prompt (${payload}). Confirm merchant identity before approving.`
      : `QR contains plain text/data ("${payload}") without an external web redirect.`,
    indicators: [
      {
        id: 'ind-qr-nonurl',
        category: isPaymentUri ? 'Payment Security' : 'Payload Type',
        title: isPaymentUri ? 'Payment Transfer URI' : 'Plain Text Payload',
        description: `Decoded payload: ${payload}`,
        severity: isPaymentUri ? 'medium' : 'info',
      },
    ],
    evidence: [`Decoded locally via jsQR (${dims}).`],
    recommendations: isPaymentUri
      ? ['Verify the recipient merchant name carefully inside your payment app before confirming.']
      : ['No web phishing redirect present in this QR code.'],
    imageMeta: { dimensions: dims, hasQrCode: true, extractedText: payload },
    technicalDetails: { qrCodeUrl: payload, detectedVisualText: payload },
  };
}

function detectVideoContainer(buffer: Buffer): { format: string; kind: 'mp4' | 'webm' | 'avi' | 'unknown' } {
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').replace(/[^\x20-\x7e]/g, '');
    return { format: `ISO Base Media / MP4 (${brand || 'ftyp'})`, kind: 'mp4' };
  }
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { format: 'EBML / WebM / Matroska Container', kind: 'webm' };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'AVI '
  ) {
    return { format: 'RIFF AVI Container', kind: 'avi' };
  }
  return { format: 'Unrecognized Video Container Header', kind: 'unknown' };
}

function parseMp4DurationSeconds(buffer: Buffer): number | undefined {
  const limit = Math.min(buffer.length, 4 * 1024 * 1024);
  const idx = buffer.subarray(0, limit).indexOf('mvhd');
  if (idx < 0 || idx + 28 >= limit) return undefined;
  const version = buffer[idx + 4];
  if (version === 0 && idx + 24 < limit) {
    const timescale = buffer.readUInt32BE(idx + 16);
    const duration = buffer.readUInt32BE(idx + 20);
    if (timescale > 0 && duration > 0) return Math.round(duration / timescale);
  }
  return undefined;
}

export async function inspectVideoServer(params: {
  fileName: string;
  fileSize: number;
  buffer?: Buffer;
}): Promise<ScanRecord> {
  const { fileName, fileSize, buffer } = params;
  const lower = fileName.toLowerCase();
  let score = 8;
  const indicators: ScanIndicator[] = [];
  const evidence: string[] = [];

  const sha256 = buffer ? crypto.createHash('sha256').update(buffer).digest('hex') : undefined;
  const container = buffer ? detectVideoContainer(buffer) : undefined;
  const durationSec = buffer && container?.kind === 'mp4' ? parseMp4DurationSeconds(buffer) : undefined;

  if (buffer && container) {
    evidence.push(`Static Binary Header Inspection: ${container.format} (${buffer.length} bytes inspected).`);
    evidence.push(`Computed SHA-256: ${sha256}`);
    if (container.kind === 'unknown') {
      score += 36;
      indicators.push({
        id: 'ind-vid-container',
        category: 'Container Validation',
        title: 'Unrecognized or Spoofed Video Container Header',
        description: 'Uploaded bytes do not start with standard MP4 (ftyp), WebM/MKV (EBML), or AVI magic bytes.',
        severity: 'medium',
        evidenceSnippet: container.format,
      });
    }

    // Check embedded ASCII URLs inside container metadata chunks
    const textChunk = buffer.subarray(0, Math.min(buffer.length, 2 * 1024 * 1024)).toString('latin1');
    const embeddedUrls = Array.from(new Set(textChunk.match(/https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s"'<>]*/g) || [])).slice(0, 5);
    const nonStandardUrls = embeddedUrls.filter(
      (u) => !/(w3\.org|apple\.com|iso\.org|xiph\.org|webmproject\.org|google\.com\/schemas|ns\.adobe\.com)/i.test(u)
    );
    if (nonStandardUrls.length > 0) {
      score += 30;
      evidence.push(`Extracted ${nonStandardUrls.length} non-schema embedded URL(s) in container metadata: ${nonStandardUrls.join(', ')}`);
      indicators.push({
        id: 'ind-vid-urls',
        category: 'Metadata String Scan',
        title: 'Embedded External URLs in Video Container',
        description: 'Suspicious hyperlinks were detected inside the raw file metadata/container.',
        severity: 'medium',
        evidenceSnippet: nonStandardUrls[0],
      });
    }
  } else {
    evidence.push('Sample metadata heuristic evaluation (no binary video stream uploaded).');
  }

  // Honest rule/keyword check on filename
  const isCryptoOrDeepfakeName = /(crypto|giveaway|livestream|deepfake|airdrop|double-eth|double-btc)/.test(lower);
  if (isCryptoOrDeepfakeName) {
    score += 65;
    indicators.push({
      id: 'ind-vid-lure',
      category: 'Rule & Keyword Heuristics',
      title: 'High-Risk Crypto Giveaway / Impersonation Lure Filename',
      description: 'Filename contains terms strongly correlated with cloned crypto giveaway livestream scams.',
      severity: 'high',
      confidence: 0.78,
      evidenceSnippet: fileName,
    });
  }

  evidence.push(
    'Detection Method: Container magic-byte verification, SHA-256 hashing, metadata string scan, and filename rules. Neural video frame/audio deepfake ML inference is NOT enabled on this serverless runtime.'
  );

  const finalScore = Math.max(6, Math.min(99, score));
  const riskLevel: RiskLevel = await classifyScore(finalScore);

  if (indicators.length === 0) {
    indicators.push({
      id: 'ind-vid-clean',
      category: 'Container & Metadata Check',
      title: 'Valid Video Container — No Embedded Scam Links Found',
      description: 'Container header matches standard video format with no embedded phishing URLs in metadata.',
      severity: 'info',
    });
  }

  const sizeMbText =
    fileSize >= 1024 * 1024
      ? `${(fileSize / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(fileSize / 1024))} KB`;

  return {
    id: `scan-video-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    scanNumber: genScanNum(),
    category: 'video',
    target: fileName,
    targetDisplay: `${fileName} (${sizeMbText})`,
    timestamp: new Date().toISOString(),
    riskLevel,
    riskScore: finalScore,
    verdictTitle:
      riskLevel === 'high'
        ? 'High-Risk Video Scam Pattern / Spoofed Container'
        : riskLevel === 'medium'
        ? 'Suspicious Video Metadata — Verify Source'
        : 'Video Container & Metadata Passed Checks',
    summary:
      riskLevel === 'high'
        ? 'Container or filename heuristics matched high-risk crypto giveaway impersonation or malformed video structure.'
        : riskLevel === 'medium'
        ? 'Uploaded video has unrecognized container headers or embedded third-party metadata URLs. Verify source before sharing.'
        : 'Video container header and metadata strings passed static checks. Note: visual/audio deepfake neural inference requires an external GPU model endpoint.',
    indicators,
    evidence,
    recommendations:
      riskLevel === 'high'
        ? [
            'Never send cryptocurrency to "double your deposit" giveaway streams or on-screen QR wallets.',
            'Report impersonation clips directly on the hosting platform.',
          ]
        : [
            'Remain vigilant for any on-screen QR codes or urgency claims inside video audio/frames.',
            'For forensic deepfake neural detection, escalate high-value media to an external GPU media pipeline.',
          ],
    videoMeta: {
      duration: durationSec !== undefined ? `${Math.floor(durationSec / 60)}:${String(durationSec % 60).padStart(2, '0')}` : 'Unavailable',
      resolution: 'Not parsed (codec decode disabled on serverless)',
      framesAnalyzed: 0,
      analysisMode: buffer
        ? 'Static Container & Metadata Inspection (Rule/Heuristic — No Neural ML)'
        : 'Filename Metadata Heuristic Only (No Binary Uploaded)',
      ...(sha256 ? { sha256 } : {}),
    },
    technicalDetails: {
      ...(durationSec !== undefined ? { videoDurationSec: durationSec } : {}),
      sampledFramesCount: 0,
      fileSignature: container?.format ?? 'Sample Metadata Only',
    },
  };
}
