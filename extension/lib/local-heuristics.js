(function (root) {
  const CYBERSHIELD_DEFAULTS = {
    apiBaseUrl: 'https://cyber-shield-steel.vercel.app',
    protectionEnabled: true,
    blockMediumRisk: false,
    notificationsEnabled: true,
    theme: 'dark',
    allowlist: [],
    chatProvider: 'auto',
    chatApiKey: '',
    chatModel: '',
    chatCustomBaseUrl: '',
  };

  // Well-known trusted apex domains skipped by automatic background onBeforeNavigate
  // (Manual popup "Scan" still sends every URL to the full CyberShield backend!)
  const FAST_SAFE_DOMAINS = new Set([
    'cyber-shield-steel.vercel.app',
    'localhost',
    '127.0.0.1',
    'google.com',
    'www.google.com',
    'accounts.google.com',
    'mail.google.com',
    'github.com',
    'microsoft.com',
    'login.microsoftonline.com',
    'apple.com',
    'vercel.com',
    'supabase.com',
    'wikipedia.org',
    'en.wikipedia.org',
    'youtube.com',
    'www.youtube.com',
    'linkedin.com',
    'www.linkedin.com',
    'amazon.com',
    'www.amazon.com',
    'openai.com',
    'chatgpt.com',
    'claude.ai',
    'gemini.google.com',
  ]);

  function normalizeApiBase(url) {
    const raw = String(url || '').trim().replace(/\/+$/, '');
    if (!raw) return CYBERSHIELD_DEFAULTS.apiBaseUrl;
    if (/^https?:\/\//i.test(raw)) return raw;
    return 'https://' + raw;
  }

  function extractHostname(url) {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch {
      return '';
    }
  }

  function isFastSafeHostname(hostname) {
    if (!hostname) return true;
    if (FAST_SAFE_DOMAINS.has(hostname)) return true;
    for (const safe of FAST_SAFE_DOMAINS) {
      if (hostname.endsWith('.' + safe)) return true;
    }
    return false;
  }

  // Offline local URL heuristic fallback if CyberShield API is unreachable
  function runLocalUrlFallback(rawUrl) {
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return null;
    }

    const hostname = parsed.hostname.toLowerCase();
    const pathLower = (parsed.pathname + parsed.search).toLowerCase();
    let score = 8;
    const indicators = [];

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      score += 45;
      indicators.push({
        id: 'local-ip-host',
        title: 'Direct IPv4 Host Address',
        severity: 'high',
        description: 'URL points directly to a numeric IP address instead of a verified domain.',
      });
    }

    if (hostname.includes('xn--')) {
      score += 40;
      indicators.push({
        id: 'local-punycode',
        title: 'Punycode Internationalized Domain',
        severity: 'high',
        description: 'Domain uses xn-- encoding, often abused for homograph lookalike attacks.',
      });
    }

    const brandTargets = ['paypal', 'microsoft', 'google', 'apple', 'amazon', 'hdfc', 'sbi', 'icici', 'chase', 'netflix'];
    const spoofedBrand = brandTargets.find(
      (b) => hostname.includes(b) && !hostname.endsWith(b + '.com') && hostname !== b + '.com'
    );
    if (spoofedBrand) {
      score += 42;
      indicators.push({
        id: 'local-brand-lookalike',
        title: 'Possible Brand Impersonation (' + spoofedBrand + ')',
        severity: 'high',
        description: 'Domain embeds a well-known brand name outside its official root domain.',
      });
    }

    const hyphenCount = (hostname.match(/-/g) || []).length;
    if (
      hyphenCount >= 2 &&
      /(pay|meter|verify|secure|auth|login|account|billing|zone|parking|invoice|update)/.test(hostname)
    ) {
      score += 36;
      indicators.push({
        id: 'local-quishing-domain',
        title: 'Hyphenated Payment / Verification Lookalike Domain',
        severity: 'high',
        description: 'Multi-hyphen domain mimics payment or verification portals.',
      });
    }

    if (/(login|verify|secure|billing|update-account|reset|wallet|signin|\/pay\b)/.test(pathLower)) {
      score += 22;
      indicators.push({
        id: 'local-sensitive-path',
        title: 'Sensitive Action Path Keywords',
        severity: 'medium',
        description: 'URL path requests login, payment, or account verification.',
      });
    }

    if (parsed.protocol === 'http:' && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      score += 18;
      indicators.push({
        id: 'local-http',
        title: 'Unencrypted HTTP Transport',
        severity: 'medium',
        description: 'Connection lacks HTTPS encryption.',
      });
    }

    score = Math.min(99, score);
    const riskLevel = score >= 70 ? 'high' : score >= 35 ? 'medium' : 'low';
    const verdictTitle =
      riskLevel === 'high'
        ? 'High-Risk Destination Blocked (Offline Heuristic)'
        : riskLevel === 'medium'
          ? 'Suspicious URL Caution (Offline Heuristic)'
          : 'No Obvious Local Threats Found';

    return {
      scanNumber: 'EXT-LOCAL',
      category: 'url',
      target: rawUrl,
      targetDisplay: hostname,
      riskLevel,
      riskScore: score,
      verdictTitle,
      summary:
        indicators.length > 0
          ? indicators.map((i) => i.title).join('; ')
          : 'Evaluated locally while backend API was unreachable.',
      indicators,
      recommendations:
        riskLevel === 'high'
          ? ['Do not enter passwords, OTPs, or payment details on this site.', 'Close this tab and return to safety.']
          : ['Verify the domain spelling before entering sensitive details.'],
      offlineFallback: true,
    };
  }

  root.CyberShieldExt = {
    DEFAULTS: CYBERSHIELD_DEFAULTS,
    normalizeApiBase,
    extractHostname,
    isFastSafeHostname,
    runLocalUrlFallback,
  };
})(typeof self !== 'undefined' ? self : window);
