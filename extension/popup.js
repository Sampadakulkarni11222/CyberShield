(function () {
  const { DEFAULTS, normalizeApiBase, runLocalUrlFallback } = self.CyberShieldExt;

  let settings = { ...DEFAULTS };
  let currentUser = null;
  let chatHistory = [];
  let activeScanner = 'url';

  const el = (id) => document.getElementById(id);

  async function apiFetch(path, opts = {}) {
    const base = normalizeApiBase(settings.apiBaseUrl);
    const res = await fetch(`${base}${path}`, {
      ...opts,
      credentials: 'include',
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'light' ? 'light' : 'dark');
    el('theme-toggle').textContent = theme === 'light' ? 'Dark' : 'Light';
  }

  async function loadSettings() {
    try {
      const resp = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
      if (resp?.settings) settings = resp.settings;
    } catch {
      const stored = await chrome.storage.local.get(Object.keys(DEFAULTS));
      settings = { ...DEFAULTS, ...stored };
    }
    applyTheme(settings.theme);
    el('backend-label').textContent = settings.apiBaseUrl;
    el('api-base-custom').value = settings.apiBaseUrl;
    if (
      settings.apiBaseUrl === 'https://cyber-shield-steel.vercel.app' ||
      settings.apiBaseUrl === 'http://localhost:3000'
    ) {
      el('api-base-select').value = settings.apiBaseUrl;
    }
    el('toggle-protection').checked = Boolean(settings.protectionEnabled);
    el('toggle-strict').checked = Boolean(settings.blockMediumRisk);

    el('ext-chat-provider').value = settings.chatProvider || 'auto';
    el('ext-chat-apikey').value = settings.chatApiKey || '';
    el('ext-chat-model').value = settings.chatModel || '';
    el('ext-chat-baseurl').value = settings.chatCustomBaseUrl || '';
    el('ext-custom-url-wrap').classList.toggle('hidden', el('ext-chat-provider').value !== 'custom');
    updateChatEngineBadge();
    renderAllowlist();
  }

  async function saveSettingsPatch(patch) {
    try {
      const resp = await chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', patch });
      if (resp?.settings) settings = resp.settings;
    } catch {
      settings = { ...settings, ...patch };
      await chrome.storage.local.set(patch);
    }
  }

  function switchMainTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.panel').forEach((p) => {
      p.classList.toggle('active', p.id === `panel-${tabName}`);
    });
    if (tabName === 'guard') {
      loadHistoryAndEvents();
    }
  }

  function switchScanner(scannerName) {
    activeScanner = scannerName;
    document.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.scanner === scannerName);
    });
    document.querySelectorAll('.scanner-form').forEach((f) => {
      f.classList.toggle('hidden', f.id !== `form-${scannerName}`);
    });
    el('scan-error').classList.add('hidden');
  }

  function updateAuthUI() {
    const rolePill = el('user-role-pill');
    const signedIn = Boolean(currentUser);

    el('auth-signed-out').classList.toggle('hidden', signedIn);
    el('auth-signed-in').classList.toggle('hidden', !signedIn);

    ['email-auth-hint', 'wa-auth-hint', 'file-auth-hint', 'video-auth-hint'].forEach((id) => {
      el(id).classList.toggle('hidden', signedIn);
    });

    if (signedIn) {
      rolePill.textContent = String(currentUser.role || 'user').toUpperCase();
      el('signed-user-name').textContent = currentUser.name || currentUser.email;
      el('signed-user-email').textContent = `${currentUser.email} (${currentUser.role})`;
    } else {
      rolePill.textContent = 'GUEST';
    }

    // Role links in History/Guard tab
    const roleLinks = el('guard-role-links');
    roleLinks.replaceChildren();
    if (signedIn) {
      roleLinks.classList.remove('hidden');
      const dashUrl =
        currentUser.role === 'admin'
          ? '/admin/dashboard'
          : currentUser.role === 'analyst'
            ? '/analyst/dashboard'
            : '/dashboard';
      const btnDash = document.createElement('button');
      btnDash.type = 'button';
      btnDash.className = 'btn btn-outline btn-sm';
      btnDash.textContent = `Open ${currentUser.role.toUpperCase()} Dashboard`;
      btnDash.addEventListener('click', () => chrome.tabs.create({ url: `${settings.apiBaseUrl}${dashUrl}` }));
      roleLinks.appendChild(btnDash);
    } else {
      roleLinks.classList.add('hidden');
    }
  }

  async function refreshSession() {
    try {
      const { ok, data } = await apiFetch('/api/auth/me', { cache: 'no-store' });
      currentUser = ok && data?.user ? data.user : null;
    } catch {
      currentUser = null;
    }
    updateAuthUI();
  }

  function showScanLoading(isLoading) {
    el('scan-loading').classList.toggle('hidden', !isLoading);
    if (isLoading) {
      el('scan-error').classList.add('hidden');
    }
  }

  function showScanError(msg) {
    const box = el('scan-error');
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  function renderScanResult(scan) {
    if (!scan) return;
    const card = el('scan-result');
    card.classList.remove('hidden', 'high', 'medium', 'low');
    const level = scan.riskLevel === 'high' || scan.riskLevel === 'medium' ? scan.riskLevel : 'low';
    card.classList.add(level);

    const badge = el('res-risk-badge');
    badge.className = `badge ${level}`;
    badge.textContent = `${level.toUpperCase()} RISK`;

    el('res-score').textContent = `${scan.riskScore ?? 0} / 100`;
    el('res-title').textContent = scan.verdictTitle || 'Inspection Complete';
    el('res-target').textContent = `${scan.scanNumber || ''} • ${scan.targetDisplay || scan.target || ''}`;
    el('res-summary').textContent = scan.summary || '';

    const list = el('res-indicators');
    list.replaceChildren();
    const indicators = Array.isArray(scan.indicators) ? scan.indicators.slice(0, 5) : [];
    for (const ind of indicators) {
      const li = document.createElement('li');
      li.className = 'ind-item';
      const strong = document.createElement('strong');
      strong.textContent = `${ind.title || 'Signal'}: `;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(ind.description || ind.evidenceSnippet || ''));
      list.appendChild(li);
    }
  }

  async function runUrlScan(url) {
    const target = String(url || '').trim();
    if (!/^https?:\/\//i.test(target)) {
      showScanError('Enter a valid URL starting with http:// or https://');
      return;
    }
    showScanLoading(true);
    try {
      const { ok, data } = await apiFetch('/api/scans/url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: target }),
      });
      if (ok && data?.scan) {
        renderScanResult(data.scan);
      } else {
        throw new Error(data?.error || 'Backend scan unavailable');
      }
    } catch (err) {
      const local = runLocalUrlFallback(target);
      if (local) {
        renderScanResult(local);
      } else {
        showScanError(err instanceof Error ? err.message : 'Failed to scan URL');
      }
    } finally {
      showScanLoading(false);
    }
  }

  async function decodeQrFromImageBlob(blob) {
    const bitmap = await createImageBitmap(blob);
    const maxDim = 1000;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height);
    if (typeof self.jsQR !== 'function') return null;
    const decoded = self.jsQR(imgData.data, width, height);
    return decoded?.data || null;
  }

  async function runQrOrImageScan({ file, urlOrPayload }) {
    showScanLoading(true);
    try {
      let decodedPayload = '';
      let sourceName = 'extension-qr.png';

      if (file) {
        sourceName = file.name || sourceName;
        try {
          decodedPayload = (await decodeQrFromImageBlob(file)) || '';
        } catch {
          decodedPayload = '';
        }
        const fd = new FormData();
        fd.append('file', file);
        if (decodedPayload) fd.append('qrPayload', decodedPayload);
        const { ok, data } = await apiFetch('/api/scans/image', { method: 'POST', body: fd });
        if (!ok) throw new Error(data?.error || 'Failed to scan QR image');
        renderScanResult(data.scan);
        return;
      }

      const rawInput = String(urlOrPayload || '').trim();
      if (!rawInput) throw new Error('Select a QR image file or enter an image URL / QR payload.');

      if (/^https?:\/\/.+\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i.test(rawInput)) {
        try {
          const imgRes = await fetch(rawInput);
          if (imgRes.ok) {
            const blob = await imgRes.blob();
            decodedPayload = (await decodeQrFromImageBlob(blob)) || '';
          }
        } catch {
          /* fall through to server/payload check */
        }
      }

      const qrPayload = decodedPayload || rawInput;
      const { ok, data } = await apiFetch('/api/scans/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceName: decodedPayload ? rawInput : 'qr-payload.png', qrPayload }),
      });
      if (!ok) throw new Error(data?.error || 'QR scan failed');
      renderScanResult(data.scan);
    } catch (err) {
      showScanError(err instanceof Error ? err.message : 'Unable to inspect QR / image.');
    } finally {
      showScanLoading(false);
    }
  }

  async function computeSha256Hex(file) {
    const buf = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function updateChatEngineBadge() {
    const p = settings.chatProvider || 'auto';
    const label =
      p === 'built-in'
        ? 'Engine: Built-in Guide'
        : p === 'auto'
          ? 'Engine: Server Auto / Built-in'
          : `Engine: ${p.toUpperCase()}${settings.chatApiKey ? ' (Your Key)' : ''}`;
    el('chat-engine-status').textContent = label;
  }

  function appendChatBubble(role, text) {
    const box = el('chat-messages');
    const div = document.createElement('div');
    div.className = `msg ${role === 'user' ? 'user' : 'bot'}`;
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  }

  async function sendChatPrompt(text) {
    const msg = String(text || '').trim();
    if (!msg) return;
    el('chat-error').classList.add('hidden');
    appendChatBubble('user', msg);
    el('chat-input').value = '';
    const typingEl = appendChatBubble('bot', 'Thinking...');

    try {
      const { ok, data } = await apiFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: chatHistory.slice(-8),
          currentPath: '/chrome-extension',
          provider: settings.chatProvider || 'auto',
          apiKey: settings.chatApiKey || undefined,
          model: settings.chatModel || undefined,
          customBaseUrl: settings.chatCustomBaseUrl || undefined,
        }),
      });

      if (!ok) {
        throw new Error(data?.error || 'Failed to get chatbot reply');
      }

      typingEl.textContent = data.reply || '';
      chatHistory.push({ role: 'user', content: msg }, { role: 'assistant', content: data.reply || '' });
    } catch (err) {
      typingEl.remove();
      el('chat-error').textContent = err instanceof Error ? err.message : 'Chatbot request failed';
      el('chat-error').classList.remove('hidden');
      el('chat-input').value = msg;
    }
  }

  async function loadHistoryAndEvents() {
    const historyContainer = el('history-list');
    const eventsContainer = el('events-list');

    if (!currentUser) {
      historyContainer.innerHTML = '<span class="brand-sub">Sign in on Account tab to view synced PostgreSQL history.</span>';
      eventsContainer.innerHTML = '<span class="brand-sub">Sign in on Account tab to view browser intercept telemetry.</span>';
      return;
    }

    try {
      const [scansRes, bpRes] = await Promise.all([apiFetch('/api/scans'), apiFetch('/api/browser-events')]);
      const scans = Array.isArray(scansRes.data?.scans) ? scansRes.data.scans.slice(0, 6) : [];
      historyContainer.replaceChildren();
      if (scans.length === 0) {
        const empty = document.createElement('span');
        empty.className = 'brand-sub';
        empty.textContent = 'No scans recorded yet.';
        historyContainer.appendChild(empty);
      } else {
        for (const s of scans) {
          const item = document.createElement('div');
          item.className = 'list-item';
          const top = document.createElement('div');
          top.className = 'row-between';
          const left = document.createElement('strong');
          left.textContent = `${s.scanNumber} • ${String(s.category || '').toUpperCase()}`;
          const badge = document.createElement('span');
          badge.className = `badge ${s.riskLevel || 'low'}`;
          badge.textContent = `${s.riskScore}/100`;
          top.appendChild(left);
          top.appendChild(badge);
          const sub = document.createElement('div');
          sub.className = 'brand-sub';
          sub.textContent = s.targetDisplay || s.verdictTitle;
          item.appendChild(top);
          item.appendChild(sub);
          historyContainer.appendChild(item);
        }
      }

      const events = Array.isArray(bpRes.data?.browserEvents) ? bpRes.data.browserEvents.slice(0, 5) : [];
      eventsContainer.replaceChildren();
      if (events.length === 0) {
        const empty = document.createElement('span');
        empty.className = 'brand-sub';
        empty.textContent = 'No recent browser blocks logged.';
        eventsContainer.appendChild(empty);
      } else {
        for (const ev of events) {
          const item = document.createElement('div');
          item.className = 'list-item';
          const top = document.createElement('div');
          top.className = 'row-between';
          const dom = document.createElement('strong');
          dom.textContent = ev.domain || ev.url;
          const act = document.createElement('span');
          act.className = 'sample-chip';
          act.textContent = ev.actionTaken;
          top.appendChild(dom);
          top.appendChild(act);
          const reason = document.createElement('div');
          reason.className = 'brand-sub';
          reason.textContent = ev.reason || '';
          item.appendChild(top);
          item.appendChild(reason);
          eventsContainer.appendChild(item);
        }
      }
    } catch {
      /* ignore load failures */
    }
  }

  function renderAllowlist() {
    const wrap = el('allowlist-items');
    wrap.replaceChildren();
    const list = Array.isArray(settings.allowlist) ? settings.allowlist : [];
    for (const domain of list) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'sample-chip';
      chip.textContent = `${domain} ×`;
      chip.title = 'Click to remove';
      chip.addEventListener('click', async () => {
        const next = settings.allowlist.filter((d) => d !== domain);
        await saveSettingsPatch({ allowlist: next });
        renderAllowlist();
      });
      wrap.appendChild(chip);
    }
  }

  async function prefillCurrentTabUrl() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url && /^https?:\/\//i.test(tab.url)) {
        el('scan-url-input').value = tab.url;
      }
      if (typeof tab?.id === 'number') {
        const cachedResp = await chrome.runtime.sendMessage({ type: 'GET_TAB_SCAN', tabId: tab.id });
        if (cachedResp?.cached) {
          renderScanResult(cachedResp.cached);
        }
      }
    } catch {
      /* ignore */
    }
  }

  async function consumePendingContextAction() {
    const stored = await chrome.storage.local.get(['pendingAction']);
    const pending = stored?.pendingAction;
    if (!pending || Date.now() - (pending.ts || 0) > 60_000) return;

    await chrome.storage.local.remove(['pendingAction']);
    if (pending.tab === 'chat' && pending.prompt) {
      switchMainTab('chat');
      await sendChatPrompt(pending.prompt);
      return;
    }

    if (pending.tab === 'scan') {
      switchMainTab('scan');
      if (pending.scanner) switchScanner(pending.scanner);
      if (pending.scanner === 'url' && pending.url) {
        el('scan-url-input').value = pending.url;
        if (pending.scan) renderScanResult(pending.scan);
      } else if (pending.scanner === 'image' && pending.imageUrl) {
        el('scan-qr-url').value = pending.imageUrl;
        await runQrOrImageScan({ urlOrPayload: pending.imageUrl });
      } else if (pending.scanner === 'whatsapp' && pending.text) {
        el('scan-wa-text').value = pending.text;
      }
    }
  }

  function bindEvents() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchMainTab(btn.dataset.tab));
    });
    document.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchScanner(btn.dataset.scanner));
    });

    el('theme-toggle').addEventListener('click', async () => {
      const nextTheme = settings.theme === 'light' ? 'dark' : 'light';
      applyTheme(nextTheme);
      await saveSettingsPatch({ theme: nextTheme });
    });

    el('btn-use-current-tab').addEventListener('click', prefillCurrentTabUrl);

    document.querySelectorAll('[data-sample-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        el('scan-url-input').value = btn.dataset.sampleUrl;
        runUrlScan(btn.dataset.sampleUrl);
      });
    });

    el('form-url').addEventListener('submit', (e) => {
      e.preventDefault();
      runUrlScan(el('scan-url-input').value);
    });

    el('form-image').addEventListener('submit', (e) => {
      e.preventDefault();
      const file = el('scan-qr-file').files?.[0] || null;
      const urlOrPayload = el('scan-qr-url').value;
      runQrOrImageScan({ file, urlOrPayload });
    });

    el('btn-qr-quishing-sample').addEventListener('click', () => {
      el('scan-qr-url').value = 'https://pay-zone4902-meter-verify.com/pay';
      runQrOrImageScan({ urlOrPayload: 'https://pay-zone4902-meter-verify.com/pay' });
    });

    el('form-email').addEventListener('submit', async (e) => {
      e.preventDefault();
      showScanLoading(true);
      try {
        const { ok, data } = await apiFetch('/api/scans/email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sender: el('scan-email-sender').value,
            subject: el('scan-email-subject').value,
            body: el('scan-email-body').value,
          }),
        });
        if (!ok) throw new Error(data?.error || 'Sign in on Account tab to scan emails.');
        renderScanResult(data.scan);
      } catch (err) {
        showScanError(err instanceof Error ? err.message : 'Email scan failed');
      } finally {
        showScanLoading(false);
      }
    });

    el('btn-wa-sample').addEventListener('click', () => {
      el('scan-wa-text').value =
        'CONGRATULATIONS! You won $5,000 Flipkart gift reward. Claim now at https://claim-prize-reward88.xyz/verify and share OTP.';
    });

    el('form-whatsapp').addEventListener('submit', async (e) => {
      e.preventDefault();
      showScanLoading(true);
      try {
        const { ok, data } = await apiFetch('/api/scans/whatsapp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: el('scan-wa-text').value }),
        });
        if (!ok) throw new Error(data?.error || 'Sign in on Account tab to inspect WhatsApp messages.');
        renderScanResult(data.scan);
      } catch (err) {
        showScanError(err instanceof Error ? err.message : 'WhatsApp scan failed');
      } finally {
        showScanLoading(false);
      }
    });

    el('scan-file-input').addEventListener('change', async () => {
      const f = el('scan-file-input').files?.[0];
      const preview = el('file-hash-preview');
      if (!f) {
        preview.classList.add('hidden');
        return;
      }
      const hex = await computeSha256Hex(f);
      preview.textContent = `SHA-256: ${hex.slice(0, 24)}... (${f.size} bytes)`;
      preview.classList.remove('hidden');
    });

    el('form-file').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = el('scan-file-input').files?.[0];
      if (!f) {
        showScanError('Select a file first.');
        return;
      }
      showScanLoading(true);
      try {
        const fd = new FormData();
        fd.append('file', f);
        const { ok, data } = await apiFetch('/api/scans/file', { method: 'POST', body: fd });
        if (!ok) throw new Error(data?.error || 'Sign in on Account tab to inspect files.');
        renderScanResult(data.scan);
      } catch (err) {
        showScanError(err instanceof Error ? err.message : 'File scan failed');
      } finally {
        showScanLoading(false);
      }
    });

    el('form-video').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = el('scan-video-input').files?.[0];
      if (!f) {
        showScanError('Select a video file first.');
        return;
      }
      showScanLoading(true);
      try {
        const fd = new FormData();
        fd.append('file', f);
        const caption = el('scan-video-caption').value.trim();
        if (caption) fd.append('caption', caption);
        const { ok, data } = await apiFetch('/api/scans/video', { method: 'POST', body: fd });
        if (!ok) throw new Error(data?.error || 'Sign in on Account tab to inspect videos.');
        renderScanResult(data.scan);
      } catch (err) {
        showScanError(err instanceof Error ? err.message : 'Video scan failed');
      } finally {
        showScanLoading(false);
      }
    });

    el('btn-clear-result').addEventListener('click', () => el('scan-result').classList.add('hidden'));
    el('btn-open-webapp-history').addEventListener('click', () => {
      chrome.tabs.create({ url: `${settings.apiBaseUrl}/${currentUser ? 'history' : 'scanner/' + activeScanner}` });
    });

    // Chat events
    el('btn-toggle-chat-api').addEventListener('click', () => {
      el('chat-api-settings').classList.toggle('hidden');
    });
    el('ext-chat-provider').addEventListener('change', (e) => {
      el('ext-custom-url-wrap').classList.toggle('hidden', e.target.value !== 'custom');
    });
    el('chat-api-settings').addEventListener('submit', async (e) => {
      e.preventDefault();
      const provider = el('ext-chat-provider').value;
      let model = el('ext-chat-model').value.trim();
      if (provider === 'gemini' && model) {
        model = model
          .replace(/^models\//i, '')
          .replace(/:(stream)?generateContent$/i, '')
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '-');
      }
      await saveSettingsPatch({
        chatProvider: provider,
        chatApiKey: el('ext-chat-apikey').value.trim(),
        chatModel: model,
        chatCustomBaseUrl: el('ext-chat-baseurl').value.trim(),
      });
      updateChatEngineBadge();
      el('chat-api-settings').classList.add('hidden');
    });
    el('form-chat').addEventListener('submit', (e) => {
      e.preventDefault();
      sendChatPrompt(el('chat-input').value);
    });

    // Guard & History
    el('toggle-protection').addEventListener('change', (e) => {
      saveSettingsPatch({ protectionEnabled: e.target.checked });
    });
    el('toggle-strict').addEventListener('change', (e) => {
      saveSettingsPatch({ blockMediumRisk: e.target.checked });
    });
    el('btn-refresh-history').addEventListener('click', loadHistoryAndEvents);
    el('btn-open-guard-page').addEventListener('click', () => {
      chrome.tabs.create({ url: `${settings.apiBaseUrl}/browser-protection` });
    });

    // Account & Backend Settings
    el('btn-login').addEventListener('click', async () => {
      el('auth-error').classList.add('hidden');
      const email = el('login-email').value.trim();
      const password = el('login-password').value;
      const { ok, data } = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!ok) {
        el('auth-error').textContent = data?.error || 'Sign-in failed.';
        el('auth-error').classList.remove('hidden');
        return;
      }
      currentUser = data.user;
      updateAuthUI();
    });

    el('btn-logout').addEventListener('click', async () => {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      currentUser = null;
      updateAuthUI();
    });

    el('api-base-select').addEventListener('change', (e) => {
      el('api-base-custom').value = e.target.value;
    });

    el('btn-save-backend').addEventListener('click', async () => {
      const nextBase = normalizeApiBase(el('api-base-custom').value);
      await saveSettingsPatch({ apiBaseUrl: nextBase });
      el('backend-label').textContent = nextBase;
      await refreshSession();
    });

    el('btn-add-allowlist').addEventListener('click', async () => {
      const raw = el('allowlist-input').value.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
      if (!raw) return;
      if (!settings.allowlist.includes(raw)) {
        await saveSettingsPatch({ allowlist: [...settings.allowlist, raw] });
        renderAllowlist();
      }
      el('allowlist-input').value = '';
    });
  }

  async function init() {
    await loadSettings();
    bindEvents();
    await refreshSession();
    await prefillCurrentTabUrl();
    await consumePendingContextAction();
  }

  init();
})();
