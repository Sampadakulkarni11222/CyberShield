import { UserRole } from '@/types';

export interface SuggestedRoute {
  label: string;
  href: string;
}

export interface ChatContextInfo {
  role: UserRole | 'guest';
  currentPath?: string;
  userName?: string;
}

interface KnowledgeTopic {
  id: string;
  keywords: string[];
  roles?: Array<UserRole | 'guest'>;
  title: string;
  answer: string;
  routes: SuggestedRoute[];
}

const CYBERSHIELD_KNOWLEDGE_TOPICS: KnowledgeTopic[] = [
  {
    id: 'overview',
    keywords: ['what is cybershield', 'overview', 'features', 'help', 'how does this work', 'capabilities', 'all features', 'what can you do'],
    title: 'CyberShield Platform Overview',
    answer:
      'CyberShield is a pre-open threat inspection platform that checks suspicious links, emails, WhatsApp forwards, files, QR codes, and videos before you interact with them.\n' +
      '- **Guests** can run URL/website checks and QR/Image scans directly from the landing page.\n' +
      '- **Standard Users** get all 6 scanners, personal Scan History, Profile preferences (Simple & Clear vs Technical Forensics), Browser Extension guard, and Messaging Guard.\n' +
      '- **Analysts** investigate escalated scans, manage Investigation Cases, curate Threat Intelligence IOCs, resolve False Positive appeals, and review user Feedback.\n' +
      '- **Admins** manage Users & Analysts, RBAC roles, Detection Rules, Scanner Settings, Integrations, Models/Datasets, Audit Logs, Incidents, and PostgreSQL Backups.',
    routes: [
      { label: 'URL Scanner', href: '/scanner/url' },
      { label: 'QR / Image Scanner', href: '/scanner/image' },
      { label: 'User Dashboard', href: '/dashboard' },
    ],
  },
  {
    id: 'url-scanner',
    keywords: ['url', 'link', 'website', 'domain', 'typosquatting', 'punycode', 'safe browsing', 'virustotal'],
    title: 'URL / Website Scanner (/scanner/url)',
    answer:
      'The **URL Scanner** checks web links before you click them:\n' +
      '- Checks against the Threat Intelligence IOC blocklist, brand typosquatting/lookalikes, hyphenated payment/verification quishing domains, raw IPv4 hosts, Punycode IDNs, risky TLDs, and URL shorteners.\n' +
      '- Performs live DNS resolution & HTTPS checks (within timeout limits) and optionally queries VirusTotal, Google Safe Browsing, AbuseIPDB, and AlienVault OTX if keys are configured.\n' +
      '- Returns a **0–100 Risk Score** (`Low Risk`, `Medium Risk`, `High Risk`) with clear action steps.',
    routes: [{ label: 'Open URL Scanner', href: '/scanner/url' }],
  },
  {
    id: 'email-scanner',
    keywords: ['email', 'inbox', 'invoice', 'spf', 'dkim', 'dmarc', 'sender', 'bec', 'attachment'],
    title: 'Email Phishing Scanner (/scanner/email)',
    answer:
      'The **Email Scanner** inspects sender addresses, subjects, body copy, and embedded links:\n' +
      '- Evaluates SPF/DKIM/DMARC authentication failure markers, display-name spoofing, free-webmail impersonation, urgent wire/gift-card pressure tactics, and suspicious attachment claims.\n' +
      '- Automatically extracts and scores embedded URLs inside the email.\n' +
      '- Requires signing in as a Standard User, Analyst, or Admin.',
    routes: [{ label: 'Open Email Scanner', href: '/scanner/email' }],
  },
  {
    id: 'whatsapp-scanner',
    keywords: ['whatsapp', 'message', 'sms', 'chat', 'forward', 'lottery', 'otp', 'job scam'],
    title: 'WhatsApp & Scam Message Scanner (/scanner/whatsapp)',
    answer:
      'The **WhatsApp Scanner** checks forwarded chat messages and shortened links for social-engineering scams:\n' +
      '- Flags prize/lottery lures, fake job offers, OTP/KYC verification tricks, urgent bank/UPI alerts, and suspicious domains.\n' +
      '- Extracts any embedded URLs and scores the combined risk cleanly in plain English.',
    routes: [
      { label: 'Open WhatsApp Scanner', href: '/scanner/whatsapp' },
      { label: 'Messaging Guard', href: '/messaging-protection' },
    ],
  },
  {
    id: 'qr-image-scanner',
    keywords: ['qr', 'quishing', 'image', 'camera', 'jsqr', 'screenshot', 'parking', 'upload qr'],
    title: 'QR Code & Image Scanner (/scanner/image)',
    answer:
      'The **QR Code / Image Scanner** decodes QR codes safely before your phone opens the link:\n' +
      '- Uses client-side **jsQR** decoding (plus camera live scan modal from the top bar) and uploads/inspects decoded URLs or scam payloads on the server.\n' +
      '- Detects quishing URLs (e.g., fake parking-meter payment domains like `pay-zone4902-meter-verify.com/pay`), UPI payment lures, credential harvesting paths, and unverified domains.',
    routes: [{ label: 'Open QR / Image Scanner', href: '/scanner/image' }],
  },
  {
    id: 'file-scanner',
    keywords: ['file', 'pdf', 'exe', 'zip', 'docm', 'entropy', 'sha-256', 'sha256', 'magic byte', 'extension', 'size limit', 'malware'],
    title: 'File & Malware Artifact Scanner (/scanner/file)',
    answer:
      'The **File Scanner** inspects files statically without executing them:\n' +
      '- Computes real **SHA-256 hashes**, **Shannon entropy** (detecting packed/encrypted payloads), and verifies **magic bytes** against the declared extension (catching spoofed `.pdf.exe` or disguised executables).\n' +
      '- Enforces Admin-configured `maxFileSizeMb` and `supportedExtensions` directly on the backend.',
    routes: [{ label: 'Open File Scanner', href: '/scanner/file' }],
  },
  {
    id: 'video-scanner',
    keywords: ['video', 'deepfake', 'mp4', 'webm', 'lip sync', 'voice clone', 'celebrity'],
    title: 'Video & Deepfake Metadata Scanner (/scanner/video)',
    answer:
      'The **Video Scanner** analyzes suspicious `.mp4`, `.mov`, and `.webm` files or captions:\n' +
      '- Computes SHA-256 digest, binary container metadata/tool signatures, and evaluates scam-context indicators (such as fake crypto giveaway or impersonation prompts) transparently without claiming unverified local neural ML inference unless a hosted AI endpoint is configured.',
    routes: [{ label: 'Open Video Scanner', href: '/scanner/video' }],
  },
  {
    id: 'history-profile-preferences',
    keywords: ['history', 'profile', 'preference', 'plain english', 'simple', 'technical forensics', 'feedback', 'password', 'forgot', 'reset', 'false positive', 'appeal'],
    title: 'Scan History, Profile Preferences, Appeals & Feedback',
    answer:
      '- **Scan History (`/history`):** Shows all scans saved strictly for your signed-in account in Supabase PostgreSQL. You can search, filter by risk/category, inspect full evidence, delete scans, or export CSV.\n' +
      '- **Profile & Preferences (`/profile`):** Toggle **Simple & Clear Mode** (`plainEnglishMode`), **High-Risk Interstitial Warnings** (`autoWarnHighRisk`), and **Email Alerts** (`emailAlerts`) — persisted in PostgreSQL via `PATCH /api/auth/me`. You can also change your password or submit feedback to analysts.\n' +
      '- **False Positive Appeals:** Any scan result lets you click *Report False Positive / Appeal*, sending it to the Analyst queue.\n' +
      '- **Forgot / Reset Password (`/auth/forgot-password`):** Generates a secure single-use, time-limited token delivered via Resend or SMTP.',
    routes: [
      { label: 'Scan History', href: '/history' },
      { label: 'Profile & Settings', href: '/profile' },
      { label: 'Forgot Password', href: '/auth/forgot-password' },
    ],
  },
  {
    id: 'protection-modules',
    keywords: ['browser', 'extension', 'messaging guard', 'interstitial', 'real-time', 'block'],
    title: 'Browser Protection & Messaging Guard',
    answer:
      '- **Browser Extension (`/browser-protection`):** Simulates and tracks real-time browser interception events (`GET/POST /api/browser-events`), triggering pre-click interstitial warnings (`/browser-protection/warning`) for dangerous URLs.\n' +
      '- **Messaging Guard (`/messaging-protection`):** Monitors incoming chat/SMS alert events and lets you mark or triage suspicious forwarded messages directly.',
    routes: [
      { label: 'Browser Extension', href: '/browser-protection' },
      { label: 'Messaging Guard', href: '/messaging-protection' },
    ],
  },
  {
    id: 'analyst-console',
    keywords: ['analyst', 'investigation', 'queue', 'case', 'ioc', 'threat intel', 'false positive', 'triage', 'report'],
    title: 'Analyst Console Capabilities',
    answer:
      'Signed-in **Analysts** (and Admins) have access to:\n' +
      '- **Dashboard (`/analyst/dashboard`):** Triage KPIs, escalations, and priority queues.\n' +
      '- **Investigation Queue (`/analyst/investigations`):** Inspect escalated scans (`/analyst/investigations/[id]`), update status/verdicts, and append notes.\n' +
      '- **Cases (`/analyst/cases`):** Create formal incident investigation cases (`POST /api/analyst/cases`) and manage case states.\n' +
      '- **Threat Intelligence (`/analyst/threat-intelligence`):** Add new IOCs (domain/IP/hash/URL) and toggle status between `active`, `monitoring`, and `deprecated`.\n' +
      '- **False Positives (`/analyst/false-positives`) & Feedback (`/analyst/feedback`):** Approve/reject user appeals and respond to user feedback.',
    routes: [
      { label: 'Analyst Dashboard', href: '/analyst/dashboard' },
      { label: 'Investigation Queue', href: '/analyst/investigations' },
      { label: 'Cases', href: '/analyst/cases' },
      { label: 'Threat Intelligence', href: '/analyst/threat-intelligence' },
      { label: 'False Positives', href: '/analyst/false-positives' },
    ],
  },
  {
    id: 'admin-console',
    keywords: ['admin', 'user', 'role', 'rbac', 'rule', 'scanner settings', 'integration', 'health', 'model', 'dataset', 'audit', 'incident', 'backup', 'snapshot', 'retention', 'rate limit'],
    title: 'Admin Console Capabilities',
    answer:
      'Signed-in **Admins** control system-wide governance & security:\n' +
      '- **Users, Analysts & Roles (`/admin/users`, `/admin/analysts`, `/admin/roles`):** Manage accounts, roles, account states, and reset user passwords.\n' +
      '- **Scanner Settings (`/admin/scanner-settings`) & Detection Rules (`/admin/detection-rules`):** Configure `maxFileSizeMb`, `supportedExtensions`, scanner timeout enforcement, scan history retention days, and toggle detection rules.\n' +
      '- **Incidents (`/admin/incidents`):** Update incident severity/status and append timeline entries stored in PostgreSQL.\n' +
      '- **Integrations (`/admin/integrations`) & System Health (`/admin/system-health`):** Ping external connectors and monitor live Supabase PostgreSQL health (`/api/health`).\n' +
      '- **Models, Datasets & Evaluation (`/admin/models`, `/admin/datasets`, `/admin/model-evaluation`):** Inspect benchmark datasets and detection engine telemetry.\n' +
      '- **Audit Logs (`/admin/audit-logs`) & Backup/Recovery (`/admin/backup-recovery`):** Review immutable security audit trails and create logical PostgreSQL snapshots with SHA-256 verification.',
    routes: [
      { label: 'Admin Dashboard', href: '/admin/dashboard' },
      { label: 'Scanner Settings', href: '/admin/scanner-settings' },
      { label: 'Incidents', href: '/admin/incidents' },
      { label: 'Backup & Recovery', href: '/admin/backup-recovery' },
    ],
  },
  {
    id: 'chatbot-api-setup',
    keywords: ['chatbot', 'api key', 'gemini', 'openai', 'groq', 'openrouter', 'claude', 'anthropic', 'custom api', 'provider'],
    title: 'Connecting Any AI API Key to This Chatbot',
    answer:
      'This CyberShield Assistant works out of the box and supports **any** external AI provider API:\n' +
      '1. **Quick per-browser setup:** Click the **API / Settings gear icon** in the chatbot header, pick your provider (**Google Gemini**, **Groq**, **OpenAI**, **OpenRouter**, **Anthropic Claude**, or **Custom OpenAI-Compatible**), and paste your API key.\n' +
      '2. **Production / Vercel setup (recommended):** Add `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `ANTHROPIC_API_KEY`, or `CUSTOM_AI_BASE_URL` + `CUSTOM_AI_API_KEY` in Vercel Environment Variables.\n' +
      '3. If no external API key is configured, it automatically uses the built-in CyberShield Knowledge Assistant so it never stops working.',
    routes: [],
  },
];

export function getKnowledgeSummaryForPrompt(): string {
  return CYBERSHIELD_KNOWLEDGE_TOPICS.map(
    (t) => `### ${t.title}\n${t.answer}\nRoutes: ${t.routes.map((r) => `${r.label} (${r.href})`).join(', ') || 'In-widget'}`
  ).join('\n\n');
}

export function buildChatbotSystemPrompt(context: ChatContextInfo): string {
  const roleLabel =
    context.role === 'guest'
      ? 'Guest (unauthenticated visitor with access to URL Scanner, QR/Image Scanner, Sign In, Register, Forgot Password)'
      : context.role === 'admin'
        ? 'Admin (full access to Admin Console, Analyst Console, and all 6 User Scanners)'
        : context.role === 'analyst'
          ? 'Security Analyst (access to Analyst Investigation Console, Cases, Threat Intel, False Positives, Reports, Feedback, and Scanners)'
          : 'Standard User (access to Dashboard, all 6 Scanners, Scan History, Profile & Preferences, Browser Extension, and Messaging Guard)';

  return [
    'You are **CyberShield Assistant**, the helpful built-in AI guide for the CyberShield web security platform.',
    `Current signed-in context: ${roleLabel}${context.userName ? ` (${context.userName})` : ''}.`,
    context.currentPath ? `User is currently viewing route: ${context.currentPath}.` : '',
    '',
    'Guidelines:',
    '- Answer questions clearly, concisely, and accurately about ANY CyberShield feature, scanner, role workflow, risk score, or security concept.',
    '- Use plain, approachable language unless the user asks for deep technical details.',
    '- Reference exact CyberShield page paths (like `/scanner/url`, `/scanner/image`, `/history`, `/profile`, `/analyst/cases`, `/admin/incidents`) when guiding the user.',
    '- Be strictly honest: do not invent nonexistent buttons, scanners, or claims (e.g., explain that File Scanner uses static SHA-256, entropy & magic bytes; Video Scanner checks metadata & context unless a hosted ML endpoint is set).',
    '- Keep responses focused (typically 2-6 short bullets or 1-2 short paragraphs).',
    '',
    '--- CYBERSHIELD FUNCTIONALITY REFERENCE ---',
    getKnowledgeSummaryForPrompt(),
  ]
    .filter(Boolean)
    .join('\n');
}

export function answerFromBuiltInKnowledge(
  question: string,
  context: ChatContextInfo
): { answer: string; suggestedLinks: SuggestedRoute[] } {
  const normalized = question.toLowerCase().trim();

  // Direct route awareness if the user asks "what does this page do" / "help here"
  const askingAboutCurrentPage =
    /\b(this page|current page|here|what does this do|how do i use this)\b/.test(normalized) &&
    context.currentPath;

  const scored = CYBERSHIELD_KNOWLEDGE_TOPICS.map((topic) => {
    let score = 0;
    for (const kw of topic.keywords) {
      if (normalized.includes(kw)) {
        score += kw.includes(' ') ? 5 : 3;
      }
    }
    if (askingAboutCurrentPage && context.currentPath) {
      const pathMatch = topic.routes.some((r) => context.currentPath?.startsWith(r.href));
      if (pathMatch) score += 8;
    }
    return { topic, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    const overview = CYBERSHIELD_KNOWLEDGE_TOPICS[0];
    const roleHint =
      context.role === 'guest'
        ? '\n\nYou are browsing as a **Guest** — you can try `/scanner/url` and `/scanner/image` immediately, or sign in at `/auth/login` for all 6 scanners and Scan History.'
        : context.role === 'analyst'
          ? '\n\nYou are signed in as an **Analyst** — you can jump to `/analyst/investigations`, `/analyst/cases`, or `/analyst/threat-intelligence`.'
          : context.role === 'admin'
            ? '\n\nYou are signed in as an **Admin** — you can manage rules, incidents, users, and PostgreSQL snapshots under `/admin/*`.'
            : '\n\nYou are signed in as a **Standard User** — you have full access to all 6 scanners, `/history`, and `/profile`.';

    return {
      answer:
        `${overview.answer}${roleHint}\n\nAsk me about any specific scanner (URL, Email, WhatsApp, QR/Image, File, Video), Risk Scores, False Positives, Analyst Cases, or Admin settings!`,
      suggestedLinks: overview.routes,
    };
  }

  const topMatches = scored.slice(0, 2);
  const answer = topMatches.map((m) => `**${m.topic.title}**\n${m.topic.answer}`).join('\n\n');
  const seen = new Set<string>();
  const suggestedLinks: SuggestedRoute[] = [];
  for (const m of topMatches) {
    for (const r of m.topic.routes) {
      if (!seen.has(r.href)) {
        seen.add(r.href);
        suggestedLinks.push(r);
      }
    }
  }

  return { answer, suggestedLinks };
}
