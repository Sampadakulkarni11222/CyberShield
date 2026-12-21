(function () {
  const { extractHostname, DEFAULTS } = self.CyberShieldExt;

  function parsePayload() {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get('data');
      if (!raw) return null;
      return JSON.parse(decodeURIComponent(raw));
    } catch {
      return null;
    }
  }

  const data = parsePayload() || {
    url: 'https://unknown-destination.example',
    riskScore: 85,
    riskLevel: 'high',
    verdictTitle: 'Deceptive Destination Blocked',
    summary: 'CyberShield intercepted this page due to elevated phishing or malware risk indicators.',
    indicators: [],
    scanNumber: 'GUARD',
  };

  document.getElementById('verdict-title').textContent = data.verdictTitle || 'Threat Blocked';
  document.getElementById('blocked-url').textContent = data.url;
  document.getElementById('verdict-summary').textContent = data.summary || '';
  document.getElementById('risk-badge').textContent = String(data.riskLevel || 'high').toUpperCase() + ' RISK';
  document.getElementById('score-badge').textContent = `Score: ${data.riskScore ?? '--'} / 100`;
  document.getElementById('scan-id-badge').textContent = data.scanNumber || 'LIVE GUARD';

  const listEl = document.getElementById('indicators-list');
  const indicators = Array.isArray(data.indicators) ? data.indicators : [];
  if (indicators.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Blocked by CyberShield URL heuristics and threat intelligence rules.';
    listEl.appendChild(li);
  } else {
    for (const ind of indicators) {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = (ind.title || 'Indicator') + ': ';
      const desc = document.createTextNode(ind.description || ind.evidenceSnippet || 'Suspicious pattern detected.');
      li.appendChild(strong);
      li.appendChild(desc);
      listEl.appendChild(li);
    }
  }

  document.getElementById('btn-return-safe').addEventListener('click', async () => {
    try {
      await chrome.runtime.sendMessage({ type: 'LOG_SAFE_RETURN', url: data.url });
    } catch {
      /* ignore */
    }
    const stored = await chrome.storage.local.get(['apiBaseUrl']);
    const base = (stored.apiBaseUrl || DEFAULTS.apiBaseUrl).replace(/\/+$/, '');
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = `${base}/browser-protection`;
    }
  });

  document.getElementById('btn-proceed-unsafe').addEventListener('click', async () => {
    const hostname = extractHostname(data.url);
    try {
      await chrome.runtime.sendMessage({
        type: 'ALLOW_TEMP_BYPASS',
        hostname,
        url: data.url,
      });
    } catch {
      /* ignore */
    }
    if (/^https?:\/\//i.test(data.url)) {
      window.location.href = data.url;
    }
  });
})();
