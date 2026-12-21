importScripts('lib/local-heuristics.js');

const {
  DEFAULTS,
  normalizeApiBase,
  extractHostname,
  isFastSafeHostname,
  runLocalUrlFallback,
} = self.CyberShieldExt;

// Cache inspected URLs for 10 minutes in memory to keep browsing snappy
const scanCache = new Map(); // url -> { scan, expiresAt }
const tempBypassDomains = new Map(); // hostname -> expiresAt
const tabScanResults = new Map(); // tabId -> { scan, updatedAt }

async function getSettings() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULTS));
  return {
    ...DEFAULTS,
    ...stored,
    apiBaseUrl: normalizeApiBase(stored.apiBaseUrl || DEFAULTS.apiBaseUrl),
    allowlist: Array.isArray(stored.allowlist) ? stored.allowlist : [],
  };
}

function isProtectedInternalOrExtensionUrl(url, apiBaseUrl) {
  if (!url || !/^https?:\/\//i.test(url)) return true;
  if (url.startsWith(apiBaseUrl)) return true;
  if (url.startsWith('http://localhost:3000')) return true;
  return false;
}

function isDomainAllowed(hostname, settings) {
  if (!hostname) return true;
  if (settings.allowlist.some((d) => hostname === d || hostname.endsWith('.' + d))) {
    return true;
  }
  const bypassExpiry = tempBypassDomains.get(hostname);
  if (bypassExpiry && bypassExpiry > Date.now()) {
    return true;
  }
  tempBypassDomains.delete(hostname);
  return false;
}

async function inspectUrlViaBackendOrLocal(url, apiBaseUrl, forceFresh = false) {
  if (!forceFresh) {
    const cached = scanCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.scan;
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${apiBaseUrl}/api/scans/url`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data && data.scan) {
        scanCache.set(url, { scan: data.scan, expiresAt: Date.now() + 10 * 60 * 1000 });
        return data.scan;
      }
    }
  } catch {
    /* network offline or timeout -> fall back cleanly */
  }

  const localScan = runLocalUrlFallback(url);
  if (localScan) {
    scanCache.set(url, { scan: localScan, expiresAt: Date.now() + 2 * 60 * 1000 });
  }
  return localScan;
}

async function logBrowserEventIfSignedIn(apiBaseUrl, url, actionTaken) {
  try {
    await fetch(`${apiBaseUrl}/api/browser-events`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, actionTaken }),
    });
  } catch {
    /* ignore if offline or guest (401) */
  }
}

function updateTabBadge(tabId, riskLevel) {
  if (!tabId || tabId < 0) return;
  let text = '';
  let color = '#14B8A6';
  if (riskLevel === 'high') {
    text = 'HIGH';
    color = '#F43F5E';
  } else if (riskLevel === 'medium') {
    text = 'WARN';
    color = '#F59E0B';
  } else if (riskLevel === 'low') {
    text = 'OK';
    color = '#10D994';
  }
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
  chrome.action.setBadgeBackgroundColor({ tabId, color }).catch(() => {});
}

function buildWarningPageUrl(url, scan) {
  const payload = {
    url,
    riskScore: scan.riskScore,
    riskLevel: scan.riskLevel,
    verdictTitle: scan.verdictTitle,
    summary: scan.summary,
    indicators: (scan.indicators || []).slice(0, 5),
    scanNumber: scan.scanNumber || 'LIVE',
  };
  const encoded = encodeURIComponent(JSON.stringify(payload));
  return chrome.runtime.getURL(`warning.html?data=${encoded}`);
}

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;
  const url = details.url;
  const settings = await getSettings();

  if (!settings.protectionEnabled) return;
  if (isProtectedInternalOrExtensionUrl(url, settings.apiBaseUrl)) return;

  const hostname = extractHostname(url);
  if (isDomainAllowed(hostname, settings)) {
    updateTabBadge(details.tabId, 'low');
    return;
  }

  // Skip remote API call on known ultra-common safe apex domains during automatic browsing
  if (isFastSafeHostname(hostname)) {
    updateTabBadge(details.tabId, 'low');
    return;
  }

  const scan = await inspectUrlViaBackendOrLocal(url, settings.apiBaseUrl);
  if (!scan) return;

  tabScanResults.set(details.tabId, { scan, updatedAt: Date.now() });
  updateTabBadge(details.tabId, scan.riskLevel);

  const shouldBlock =
    scan.riskLevel === 'high' || (settings.blockMediumRisk && scan.riskLevel === 'medium');

  if (shouldBlock) {
    const warningUrl = buildWarningPageUrl(url, scan);
    chrome.tabs.update(details.tabId, { url: warningUrl }).catch(() => {});
    logBrowserEventIfSignedIn(settings.apiBaseUrl, url, 'warned');

    if (settings.notificationsEnabled) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: `CyberShield Blocked ${scan.riskLevel.toUpperCase()} Risk Site`,
        message: `${hostname} scored ${scan.riskScore}/100: ${scan.verdictTitle}`,
      });
    }
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabScanResults.delete(tabId);
});

// Setup right-click context menus on install / startup
function registerContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'cs-scan-link',
      title: 'Scan link with CyberShield',
      contexts: ['link'],
    });
    chrome.contextMenus.create({
      id: 'cs-scan-qr-image',
      title: 'Scan QR / Image with CyberShield',
      contexts: ['image'],
    });
    chrome.contextMenus.create({
      id: 'cs-scan-selection',
      title: 'Check selected text for scams (CyberShield)',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: 'cs-ask-ai',
      title: 'Ask CyberShield AI about this',
      contexts: ['selection'],
    });
  });
}

chrome.runtime.onInstalled.addListener(registerContextMenus);
chrome.runtime.onStartup.addListener(registerContextMenus);

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const settings = await getSettings();

  if (info.menuItemId === 'cs-scan-link' && info.linkUrl) {
    const scan = await inspectUrlViaBackendOrLocal(info.linkUrl, settings.apiBaseUrl, true);
    if (scan) {
      await chrome.storage.local.set({
        pendingAction: {
          tab: 'scan',
          scanner: 'url',
          url: info.linkUrl,
          scan,
          ts: Date.now(),
        },
      });
      if (scan.riskLevel === 'high' && tab?.id) {
        chrome.tabs.update(tab.id, { url: buildWarningPageUrl(info.linkUrl, scan) });
      } else if (settings.notificationsEnabled) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon128.png',
          title: `CyberShield Link Check: ${scan.riskScore}/100 (${scan.riskLevel.toUpperCase()})`,
          message: `${scan.targetDisplay}: ${scan.verdictTitle}. Open CyberShield popup for full details.`,
        });
      }
    }
    return;
  }

  if (info.menuItemId === 'cs-scan-qr-image' && info.srcUrl) {
    await chrome.storage.local.set({
      pendingAction: {
        tab: 'scan',
        scanner: 'image',
        imageUrl: info.srcUrl,
        ts: Date.now(),
      },
    });
    if (chrome.action.openPopup) {
      chrome.action.openPopup().catch(() => {});
    }
    return;
  }

  if (info.menuItemId === 'cs-scan-selection' && info.selectionText) {
    await chrome.storage.local.set({
      pendingAction: {
        tab: 'scan',
        scanner: 'whatsapp',
        text: info.selectionText.slice(0, 4000),
        ts: Date.now(),
      },
    });
    if (chrome.action.openPopup) {
      chrome.action.openPopup().catch(() => {});
    }
    return;
  }

  if (info.menuItemId === 'cs-ask-ai' && info.selectionText) {
    await chrome.storage.local.set({
      pendingAction: {
        tab: 'chat',
        prompt: `Is this suspicious or safe? Explain what CyberShield indicators apply:\n\n"${info.selectionText.slice(0, 600)}"`,
        ts: Date.now(),
      },
    });
    if (chrome.action.openPopup) {
      chrome.action.openPopup().catch(() => {});
    }
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    const settings = await getSettings();

    if (msg?.type === 'GET_SETTINGS') {
      sendResponse({ ok: true, settings });
      return;
    }

    if (msg?.type === 'SAVE_SETTINGS') {
      const next = {
        ...settings,
        ...(msg.patch || {}),
        apiBaseUrl: normalizeApiBase(msg.patch?.apiBaseUrl ?? settings.apiBaseUrl),
      };
      await chrome.storage.local.set(next);
      sendResponse({ ok: true, settings: next });
      return;
    }

    if (msg?.type === 'ALLOW_TEMP_BYPASS' && msg.hostname) {
      tempBypassDomains.set(String(msg.hostname).toLowerCase(), Date.now() + 15 * 60 * 1000);
      if (msg.url) {
        await logBrowserEventIfSignedIn(settings.apiBaseUrl, msg.url, 'bypassed');
      }
      sendResponse({ ok: true });
      return;
    }

    if (msg?.type === 'LOG_SAFE_RETURN' && msg.url) {
      await logBrowserEventIfSignedIn(settings.apiBaseUrl, msg.url, 'returned_to_safety');
      sendResponse({ ok: true });
      return;
    }

    if (msg?.type === 'GET_TAB_SCAN' && typeof msg.tabId === 'number') {
      sendResponse({ ok: true, cached: tabScanResults.get(msg.tabId)?.scan || null });
      return;
    }

    if (msg?.type === 'CLEAR_SCAN_CACHE') {
      scanCache.clear();
      sendResponse({ ok: true });
      return;
    }

    sendResponse({ ok: false, error: 'Unknown message type' });
  })();

  return true;
});
