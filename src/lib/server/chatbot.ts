import {
  answerFromBuiltInKnowledge,
  buildChatbotSystemPrompt,
  ChatContextInfo,
  SuggestedRoute,
} from '@/lib/cybershieldKnowledge';
import { logger } from '@/lib/server/logger';

export type ChatProviderId =
  | 'auto'
  | 'gemini'
  | 'groq'
  | 'openai'
  | 'openrouter'
  | 'anthropic'
  | 'custom'
  | 'built-in';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequestInput {
  message: string;
  history?: ChatTurn[];
  context: ChatContextInfo;
  provider?: ChatProviderId;
  apiKey?: string;
  model?: string;
  customBaseUrl?: string;
}

export interface ChatGenerationResult {
  reply: string;
  providerUsed: Exclude<ChatProviderId, 'auto'>;
  modelUsed: string;
  fallbackReason?: string;
  suggestedLinks: SuggestedRoute[];
}

export interface ProviderOptionMetadata {
  id: Exclude<ChatProviderId, 'auto' | 'built-in'>;
  label: string;
  defaultModel: string;
  supportsCustomBaseUrl?: boolean;
  envConfigured: boolean;
}

const DEFAULT_MODELS: Record<Exclude<ChatProviderId, 'auto' | 'built-in'>, string> = {
  gemini: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  groq: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
  openai: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
  openrouter: process.env.OPENROUTER_MODEL?.trim() || 'meta-llama/llama-3.3-70b-instruct:free',
  anthropic: process.env.ANTHROPIC_MODEL?.trim() || 'claude-3-5-haiku-latest',
  custom: process.env.CUSTOM_AI_MODEL?.trim() || process.env.HOSTED_AI_MODEL?.trim() || 'gpt-4o-mini',
};

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) return false;
  const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function validateCustomAiEndpoint(rawUrl: string, allowLocalInDev = false): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid custom AI endpoint URL.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Custom AI endpoint URL must not embed credentials.');
  }

  const isLocalDev = allowLocalInDev && process.env.NODE_ENV !== 'production';
  if (parsed.protocol !== 'https:') {
    if (!(isLocalDev && parsed.protocol === 'http:' && isPrivateOrLocalHostname(parsed.hostname))) {
      throw new Error('Custom AI endpoint must use https://.');
    }
  }

  if (process.env.NODE_ENV === 'production' && isPrivateOrLocalHostname(parsed.hostname)) {
    throw new Error('Custom AI endpoint cannot target private or local network hosts.');
  }

  return parsed.toString().replace(/\/+$/, '');
}

function normalizeOpenAiCompletionsUrl(baseUrl: string): string {
  const clean = baseUrl.replace(/\/+$/, '');
  if (/\/chat\/completions$/i.test(clean)) return clean;
  if (/\/v\d+$/i.test(clean)) return `${clean}/chat/completions`;
  return `${clean}/v1/chat/completions`;
}

function getServerEnvApiKey(provider: Exclude<ChatProviderId, 'auto' | 'built-in'>): string {
  switch (provider) {
    case 'gemini':
      return process.env.GEMINI_API_KEY?.trim() || '';
    case 'groq':
      return process.env.GROQ_API_KEY?.trim() || '';
    case 'openai':
      return process.env.OPENAI_API_KEY?.trim() || '';
    case 'openrouter':
      return process.env.OPENROUTER_API_KEY?.trim() || '';
    case 'anthropic':
      return process.env.ANTHROPIC_API_KEY?.trim() || '';
    case 'custom':
      return process.env.CUSTOM_AI_API_KEY?.trim() || process.env.HOSTED_AI_API_KEY?.trim() || '';
  }
}

function getServerEnvCustomBaseUrl(): string {
  return process.env.CUSTOM_AI_BASE_URL?.trim() || process.env.HOSTED_AI_ENDPOINT?.trim() || '';
}

export function getChatbotServerStatus(): {
  defaultProvider: Exclude<ChatProviderId, 'auto'>;
  hasAnyServerKey: boolean;
  providers: ProviderOptionMetadata[];
} {
  const order: Array<Exclude<ChatProviderId, 'auto' | 'built-in'>> = [
    'gemini',
    'groq',
    'openai',
    'openrouter',
    'anthropic',
    'custom',
  ];

  const labels: Record<Exclude<ChatProviderId, 'auto' | 'built-in'>, string> = {
    gemini: 'Google Gemini',
    groq: 'Groq (Llama / Mixtral)',
    openai: 'OpenAI (GPT)',
    openrouter: 'OpenRouter (Multi-Model)',
    anthropic: 'Anthropic Claude',
    custom: 'Custom OpenAI-Compatible API',
  };

  const providers: ProviderOptionMetadata[] = order.map((id) => ({
    id,
    label: labels[id],
    defaultModel: DEFAULT_MODELS[id],
    supportsCustomBaseUrl: id === 'custom',
    envConfigured:
      id === 'custom'
        ? Boolean(getServerEnvCustomBaseUrl() && getServerEnvApiKey('custom'))
        : Boolean(getServerEnvApiKey(id)),
  }));

  const preferredEnv = process.env.AI_PROVIDER?.trim().toLowerCase() as ChatProviderId | undefined;
  let defaultProvider: Exclude<ChatProviderId, 'auto'> = 'built-in';

  if (preferredEnv && preferredEnv !== 'auto' && preferredEnv !== 'built-in') {
    const matched = providers.find((p) => p.id === preferredEnv && p.envConfigured);
    if (matched) defaultProvider = matched.id;
  }

  if (defaultProvider === 'built-in') {
    const firstConfigured = providers.find((p) => p.envConfigured);
    if (firstConfigured) defaultProvider = firstConfigured.id;
  }

  return {
    defaultProvider,
    hasAnyServerKey: providers.some((p) => p.envConfigured),
    providers,
  };
}

function extractSuggestedRoutesFromText(reply: string, context: ChatContextInfo): SuggestedRoute[] {
  const candidates: Array<{ path: string; label: string }> = [
    { path: '/scanner/url', label: 'URL Scanner' },
    { path: '/scanner/email', label: 'Email Scanner' },
    { path: '/scanner/whatsapp', label: 'WhatsApp Scanner' },
    { path: '/scanner/image', label: 'QR / Image Scanner' },
    { path: '/scanner/file', label: 'File Scanner' },
    { path: '/scanner/video', label: 'Video Scanner' },
    { path: '/history', label: 'Scan History' },
    { path: '/profile', label: 'Profile & Settings' },
    { path: '/browser-protection', label: 'Browser Extension' },
    { path: '/messaging-protection', label: 'Messaging Guard' },
    { path: '/analyst/dashboard', label: 'Analyst Dashboard' },
    { path: '/analyst/investigations', label: 'Investigations' },
    { path: '/analyst/cases', label: 'Cases' },
    { path: '/analyst/threat-intelligence', label: 'Threat Intel' },
    { path: '/analyst/false-positives', label: 'False Positives' },
    { path: '/admin/dashboard', label: 'Admin Dashboard' },
    { path: '/admin/incidents', label: 'Incidents' },
    { path: '/admin/scanner-settings', label: 'Scanner Settings' },
    { path: '/admin/backup-recovery', label: 'Backup & Recovery' },
  ];

  const found: SuggestedRoute[] = [];
  for (const c of candidates) {
    if (reply.includes(c.path)) {
      if (context.role === 'guest' && !c.path.startsWith('/scanner/url') && !c.path.startsWith('/scanner/image')) {
        continue;
      }
      if (context.role === 'user' && (c.path.startsWith('/analyst/') || c.path.startsWith('/admin/'))) {
        continue;
      }
      if (context.role === 'analyst' && c.path.startsWith('/admin/')) {
        continue;
      }
      found.push({ label: c.label, href: c.path });
    }
    if (found.length >= 3) break;
  }
  return found;
}

export function normalizeGeminiModel(rawModel: string): string {
  let clean = rawModel.trim().replace(/^["'`]+|["'`]+$/g, '');
  if (!clean) return 'gemini-2.5-flash';

  if (/^AIza[0-9A-Za-z_-]{15,}$/.test(clean)) {
    throw new Error(
      'An API key was entered in the Model Override box. Leave Model Override blank to use gemini-2.5-flash.'
    );
  }

  const urlMatch = clean.match(/\/models\/([^/?#:]+)/i);
  if (urlMatch?.[1]) {
    clean = urlMatch[1];
  }

  clean = clean
    .replace(/^models\//i, '')
    .replace(/:(stream)?generateContent$/i, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');

  if (!clean || !/^[a-z0-9._-]{2,80}$/.test(clean)) {
    return 'gemini-2.5-flash';
  }
  return clean;
}

async function callGeminiSingle(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  history: ChatTurn[];
  message: string;
}): Promise<{ ok: true; text: string } | { ok: false; status: number; message: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(params.model)}:generateContent`;
  const contents = [
    ...params.history.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    {
      role: 'user',
      parts: [{ text: params.message }],
    },
  ];

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey,
    },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      system_instruction: { parts: [{ text: params.systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 750,
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      message: data?.error?.message || `Gemini API returned HTTP ${res.status}`,
    };
  }

  const text = data?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text || '')
    .join('')
    .trim();
  if (!text) {
    return { ok: false, status: 502, message: 'Gemini API returned an empty response.' };
  }
  return { ok: true, text };
}

async function callGemini(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  history: ChatTurn[];
  message: string;
}): Promise<{ text: string; modelUsed: string }> {
  const primaryModel = normalizeGeminiModel(params.model);
  const candidates = Array.from(
    new Set([primaryModel, 'gemini-2.5-flash', 'gemini-2.0-flash'])
  );

  let lastError = 'Gemini API request failed.';
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const attempt = await callGeminiSingle({ ...params, model: candidate });
    if (attempt.ok) {
      return { text: attempt.text, modelUsed: candidate };
    }
    lastError = attempt.message;
    const isModelFormatOrNotFound =
      attempt.status === 404 ||
      /unexpected model name format|is not found|not supported for generateContent/i.test(
        attempt.message
      );
    if (!isModelFormatOrNotFound) {
      break;
    }
  }

  throw new Error(lastError);
}

async function callOpenAiCompatible(params: {
  endpointUrl: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  history: ChatTurn[];
  message: string;
  extraHeaders?: Record<string, string>;
}): Promise<string> {
  const messages = [
    { role: 'system', content: params.systemPrompt },
    ...params.history.map((turn) => ({ role: turn.role, content: turn.content })),
    { role: 'user', content: params.message },
  ];

  const res = await fetch(params.endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(params.apiKey ? { Authorization: `Bearer ${params.apiKey}` } : {}),
      ...(params.extraHeaders || {}),
    },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      model: params.model,
      messages,
      temperature: 0.35,
      max_tokens: 750,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data?.error?.message || data?.message || `AI API returned HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error('AI API returned an empty completion.');
  }
  return text;
}

async function callAnthropic(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  history: ChatTurn[];
  message: string;
}): Promise<string> {
  const messages = [
    ...params.history.map((turn) => ({ role: turn.role, content: turn.content })),
    { role: 'user', content: params.message },
  ];

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': params.apiKey,
      'anthropic-version': '2023-06-01',
    },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      model: params.model,
      max_tokens: 750,
      temperature: 0.35,
      system: params.systemPrompt,
      messages,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data?.error?.message || `Anthropic API returned HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  const text = Array.isArray(data?.content)
    ? data.content
        .filter((b: { type?: string }) => b.type === 'text')
        .map((b: { text?: string }) => b.text || '')
        .join('\n')
        .trim()
    : '';
  if (!text) {
    throw new Error('Anthropic API returned an empty response.');
  }
  return text;
}

export async function generateCyberShieldReply(
  input: ChatRequestInput
): Promise<ChatGenerationResult> {
  const message = input.message.trim();
  const history = (input.history || []).slice(-10);
  const systemPrompt = buildChatbotSystemPrompt(input.context);
  const serverStatus = getChatbotServerStatus();

  const requestedProvider = input.provider || 'auto';
  const clientApiKey = input.apiKey?.trim() || '';
  const hasClientKey = Boolean(clientApiKey);

  // Explicit built-in mode requested or auto mode with zero server keys & no client key
  if (
    requestedProvider === 'built-in' ||
    (requestedProvider === 'auto' && !hasClientKey && !serverStatus.hasAnyServerKey)
  ) {
    const local = answerFromBuiltInKnowledge(message, input.context);
    return {
      reply: local.answer,
      providerUsed: 'built-in',
      modelUsed: 'cybershield-knowledge-v1',
      suggestedLinks: local.suggestedLinks,
    };
  }

  const resolvedProvider: Exclude<ChatProviderId, 'auto' | 'built-in'> =
    requestedProvider === 'auto'
      ? (serverStatus.defaultProvider === 'built-in' ? 'gemini' : serverStatus.defaultProvider)
      : requestedProvider;

  const effectiveApiKey = clientApiKey || getServerEnvApiKey(resolvedProvider);
  const effectiveModel = input.model?.trim() || DEFAULT_MODELS[resolvedProvider];

  if (!effectiveApiKey && resolvedProvider !== 'custom') {
    if (hasClientKey) {
      throw new Error(`Missing API key for ${resolvedProvider}.`);
    }
    const local = answerFromBuiltInKnowledge(message, input.context);
    return {
      reply: local.answer,
      providerUsed: 'built-in',
      modelUsed: 'cybershield-knowledge-v1',
      fallbackReason: `No API key configured for ${resolvedProvider}; answered with built-in CyberShield guide.`,
      suggestedLinks: local.suggestedLinks,
    };
  }

  let customEndpoint = '';
  if (resolvedProvider === 'custom') {
    const rawCustomUrl = input.customBaseUrl?.trim() || getServerEnvCustomBaseUrl();
    if (!rawCustomUrl) {
      if (input.customBaseUrl !== undefined || hasClientKey) {
        throw new Error('Custom provider requires a valid https:// base URL.');
      }
      const local = answerFromBuiltInKnowledge(message, input.context);
      return {
        reply: local.answer,
        providerUsed: 'built-in',
        modelUsed: 'cybershield-knowledge-v1',
        fallbackReason: 'No custom AI base URL configured; answered with built-in CyberShield guide.',
        suggestedLinks: local.suggestedLinks,
      };
    }
    customEndpoint = normalizeOpenAiCompletionsUrl(
      validateCustomAiEndpoint(rawCustomUrl, true)
    );
  }

  try {
    let reply = '';
    let finalModelUsed = effectiveModel;
    if (resolvedProvider === 'gemini') {
      const geminiResult = await callGemini({
        apiKey: effectiveApiKey,
        model: effectiveModel,
        systemPrompt,
        history,
        message,
      });
      reply = geminiResult.text;
      finalModelUsed = geminiResult.modelUsed;
    } else if (resolvedProvider === 'anthropic') {
      reply = await callAnthropic({
        apiKey: effectiveApiKey,
        model: effectiveModel,
        systemPrompt,
        history,
        message,
      });
    } else {
      const endpointByProvider: Record<'groq' | 'openai' | 'openrouter' | 'custom', string> = {
        groq: 'https://api.groq.com/openai/v1/chat/completions',
        openai: 'https://api.openai.com/v1/chat/completions',
        openrouter: 'https://openrouter.ai/api/v1/chat/completions',
        custom: customEndpoint,
      };

      const extraHeaders: Record<string, string> | undefined =
        resolvedProvider === 'openrouter'
          ? {
              'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://cyber-shield-steel.vercel.app',
              'X-Title': 'CyberShield Assistant',
            }
          : undefined;

      reply = await callOpenAiCompatible({
        endpointUrl: endpointByProvider[resolvedProvider],
        apiKey: effectiveApiKey,
        model: effectiveModel,
        systemPrompt,
        history,
        message,
        extraHeaders,
      });
    }

    return {
      reply,
      providerUsed: resolvedProvider,
      modelUsed: finalModelUsed,
      suggestedLinks: extractSuggestedRoutesFromText(reply, input.context),
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Upstream AI provider error';
    logger.warn('chatbot_upstream_failed', {
      provider: resolvedProvider,
      model: effectiveModel,
      reason,
    });

    // If the user explicitly supplied their own BYOK credentials, surface the error directly
    if (hasClientKey || Boolean(input.customBaseUrl?.trim())) {
      throw new Error(`${resolvedProvider.toUpperCase()} error: ${reason}`);
    }

    // Otherwise fall back gracefully so visitors always get a helpful answer
    const local = answerFromBuiltInKnowledge(message, input.context);
    return {
      reply: local.answer,
      providerUsed: 'built-in',
      modelUsed: 'cybershield-knowledge-v1',
      fallbackReason: `${resolvedProvider} unavailable; answered from built-in CyberShield knowledge.`,
      suggestedLinks: local.suggestedLinks,
    };
  }
}
