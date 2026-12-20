'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bot,
  Send,
  Settings2,
  X,
  RotateCcw,
  Sparkles,
  ArrowRight,
  KeyRound,
  ShieldCheck,
  AlertCircle,
  Check,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

type ProviderId =
  | 'auto'
  | 'gemini'
  | 'groq'
  | 'openai'
  | 'openrouter'
  | 'anthropic'
  | 'custom'
  | 'built-in';

interface SuggestedLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  providerUsed?: string;
  modelUsed?: string;
  fallbackReason?: string;
  suggestedLinks?: SuggestedLink[];
}

interface ProviderOptionMeta {
  id: Exclude<ProviderId, 'auto' | 'built-in'>;
  label: string;
  defaultModel: string;
  supportsCustomBaseUrl?: boolean;
  envConfigured: boolean;
}

interface SavedApiSettings {
  provider: ProviderId;
  apiKey: string;
  model: string;
  customBaseUrl: string;
}

const STORAGE_KEY = 'cybershield_chatbot_settings_v1';

const DEFAULT_SETTINGS: SavedApiSettings = {
  provider: 'auto',
  apiKey: '',
  model: '',
  customBaseUrl: '',
};

const PROVIDER_MODELS: Record<string, string> = {
  gemini: 'gemini-2.5-flash',
  groq: 'llama-3.3-70b-versatile',
  openai: 'gpt-4o-mini',
  openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
  anthropic: 'claude-3-5-haiku-latest',
  custom: 'gpt-4o-mini',
};

function renderFormattedText(content: string): React.ReactNode {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={lineIdx} className="h-1" />;
        }
        const isBullet = /^[-*•]\s+/.test(trimmed);
        const body = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : line;

        const tokens = body.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        const rendered = tokens.map((tok, i) => {
          if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
            return (
              <strong key={i} className="font-semibold text-text-primary">
                {tok.slice(2, -2)}
              </strong>
            );
          }
          if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
            return (
              <code
                key={i}
                className="px-1 py-0.5 rounded bg-surface-raised border border-border-subtle font-mono text-[11px] text-primary"
              >
                {tok.slice(1, -1)}
              </code>
            );
          }
          return <React.Fragment key={i}>{tok}</React.Fragment>;
        });

        if (isBullet) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-1">
              <span className="text-primary font-bold shrink-0 mt-0.5">•</span>
              <span className="min-w-0 break-words">{rendered}</span>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="break-words">
            {rendered}
          </p>
        );
      })}
    </div>
  );
}

export function CyberShieldChatbot() {
  const { user } = useAuth();
  const pathname = usePathname();
  const role = user?.role ?? 'guest';

  const [open, setOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [settingsSavedNotice, setSettingsSavedNotice] = useState(false);

  const [serverStatus, setServerStatus] = useState<{
    defaultProvider: string;
    hasAnyServerKey: boolean;
    providers: ProviderOptionMeta[];
  } | null>(null);

  const [settings, setSettings] = useState<SavedApiSettings>(DEFAULT_SETTINGS);
  const [draftSettings, setDraftSettings] = useState<SavedApiSettings>(DEFAULT_SETTINGS);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const initialGreeting = useMemo<ChatMessage>(() => {
    const roleGreeting =
      role === 'admin'
        ? 'You are signed in as **Admin** — ask me about Users, Detection Rules, Scanner Settings, Incidents, Backups, or any of the 6 scanners.'
        : role === 'analyst'
          ? 'You are signed in as **Analyst** — ask me about Investigation Queue, Cases, Threat Intel IOCs, False Positive appeals, or Scanners.'
          : role === 'user'
            ? 'Ask me how any of the 6 CyberShield scanners, Risk Scores, History, Profile preferences, or Browser & Messaging Guards work.'
            : 'Ask me about any CyberShield scanner (URL, Email, WhatsApp, QR/Image, File, Video), Risk Scores, or how roles work!';

    return {
      id: 'welcome',
      role: 'assistant',
      content: `Hi${user?.name ? ` **${user.name.split(' ')[0]}**` : ''}! I'm **CyberShield Assistant**.\n\n${roleGreeting}\n\nTip: Click the **Settings gear** anytime to connect your own Gemini, Groq, OpenAI, OpenRouter, Claude, or Custom API key.`,
      providerUsed: 'built-in',
      suggestedLinks:
        role === 'admin'
          ? [
              { label: 'Admin Dashboard', href: '/admin/dashboard' },
              { label: 'Incidents', href: '/admin/incidents' },
            ]
          : role === 'analyst'
            ? [
                { label: 'Investigations', href: '/analyst/investigations' },
                { label: 'Cases', href: '/analyst/cases' },
              ]
            : [
                { label: 'URL Scanner', href: '/scanner/url' },
                { label: 'QR / Image Scanner', href: '/scanner/image' },
              ],
    };
  }, [role, user?.name]);

  const [messages, setMessages] = useState<ChatMessage[]>([initialGreeting]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [initialGreeting];
      }
      return prev;
    });
  }, [initialGreeting]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedApiSettings>;
        const loaded: SavedApiSettings = {
          provider: (parsed.provider as ProviderId) || 'auto',
          apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
          model: typeof parsed.model === 'string' ? parsed.model : '',
          customBaseUrl: typeof parsed.customBaseUrl === 'string' ? parsed.customBaseUrl : '',
        };
        setSettings(loaded);
        setDraftSettings(loaded);
      }
    } catch {
      /* ignore corrupted localStorage */
    }
  }, []);

  useEffect(() => {
    if (!open || serverStatus) return;
    fetch('/api/chat', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setServerStatus(data);
      })
      .catch(() => {
        /* non-fatal */
      });
  }, [open, serverStatus]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open, showSettings]);

  const starterPrompts = useMemo(() => {
    if (role === 'admin') {
      return [
        'Explain all Admin features & PostgreSQL backups',
        'How do Scanner Settings & retention work?',
        'How does QR quishing detection work?',
      ];
    }
    if (role === 'analyst') {
      return [
        'How do I create Cases & manage IOC states?',
        'How do False Positive appeals work?',
        'Explain all 6 scanners in CyberShield',
      ];
    }
    return [
      'What can CyberShield scan?',
      'How does QR quishing detection work?',
      'How are Risk Scores calculated?',
      'How do I connect my AI API key?',
    ];
  }, [role]);

  const activeEngineLabel = useMemo(() => {
    if (settings.provider !== 'auto') {
      if (settings.provider === 'built-in') return 'Built-in Guide';
      return `${settings.provider.toUpperCase()}${settings.apiKey ? ' (Your Key)' : ''}`;
    }
    if (serverStatus?.hasAnyServerKey) {
      return `${serverStatus.defaultProvider.toUpperCase()} (Server)`;
    }
    return 'Built-in Guide';
  }, [settings, serverStatus]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    let normalizedModel = draftSettings.model.trim();
    if (draftSettings.provider === 'gemini' && normalizedModel) {
      normalizedModel = normalizedModel
        .replace(/^models\//i, '')
        .replace(/:(stream)?generateContent$/i, '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-');
    }
    const nextSettings: SavedApiSettings = {
      ...draftSettings,
      apiKey: draftSettings.apiKey.trim(),
      model: normalizedModel,
      customBaseUrl: draftSettings.customBaseUrl.trim(),
    };
    setDraftSettings(nextSettings);
    setSettings(nextSettings);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
    } catch {
      /* ignore storage errors */
    }
    setErrorBanner(null);
    setSettingsSavedNotice(true);
    setTimeout(() => {
      setSettingsSavedNotice(false);
      setShowSettings(false);
    }, 600);
  };

  const handleResetSettings = () => {
    setDraftSettings(DEFAULT_SETTINGS);
    setSettings(DEFAULT_SETTINGS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setErrorBanner(null);
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setErrorBanner(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          currentPath: pathname || '/',
          provider: settings.provider,
          apiKey: settings.apiKey || undefined,
          model: settings.model || undefined,
          customBaseUrl: settings.customBaseUrl || undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }

      const assistantMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: String(data.reply || ''),
        providerUsed: data.providerUsed,
        modelUsed: data.modelUsed,
        fallbackReason: data.fallbackReason,
        suggestedLinks: Array.isArray(data.suggestedLinks) ? data.suggestedLinks : [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach assistant.';
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      setInput((prev) => prev || trimmed);
      setErrorBanner(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end gap-3 pointer-events-none">
      {open && (
        <section
          aria-label="CyberShield AI Assistant"
          className="pointer-events-auto w-[calc(100vw-2rem)] sm:w-[410px] max-h-[min(82vh,640px)] flex flex-col rounded-2xl border border-border-cyber bg-surface/95 backdrop-blur-xl shadow-glass overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border-glass bg-surface-raised/80 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-9 rounded-xl bg-primary/15 border border-primary/35 flex items-center justify-center shrink-0">
                <Bot size={18} className="text-primary" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold text-text-primary truncate">
                    CyberShield Assistant
                  </h2>
                  <Sparkles size={13} className="text-primary shrink-0" />
                </div>
                <p className="text-[11px] font-mono text-text-muted truncate">
                  Engine: <span className="text-primary font-semibold">{activeEngineLabel}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowSettings((s) => !s)}
                title="AI API Provider Settings"
                aria-label="AI API Provider Settings"
                className={cn(
                  'p-2 rounded-lg transition-colors text-text-secondary hover:text-text-primary hover:bg-surface-elevated',
                  showSettings && 'bg-primary/15 text-primary'
                )}
              >
                <Settings2 size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessages([initialGreeting]);
                  setErrorBanner(null);
                }}
                title="Reset Conversation"
                aria-label="Reset Conversation"
                className="p-2 rounded-lg transition-colors text-text-secondary hover:text-text-primary hover:bg-surface-elevated"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close Assistant"
                aria-label="Close Assistant"
                className="p-2 rounded-lg transition-colors text-text-secondary hover:text-text-primary hover:bg-surface-elevated"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Bring-Your-Own-API Settings Drawer */}
          {showSettings ? (
            <form
              onSubmit={handleSaveSettings}
              className="p-4 space-y-3 overflow-y-auto bg-surface/95 flex-1 text-xs"
            >
              <div className="p-3 rounded-xl bg-primary/10 border border-primary/25 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-primary">
                  <KeyRound size={14} />
                  <span>Connect Any AI API (Optional)</span>
                </div>
                <p className="text-[11px] text-text-secondary leading-relaxed">
                  Choose any provider and paste your API key (saved only in your browser localStorage), or keep <strong>Server Auto</strong> to use environment variables or the Built-in Knowledge Guide.
                </p>
              </div>

              <div className="space-y-1">
                <label htmlFor="chatbot-provider" className="block font-semibold text-text-secondary">
                  AI Provider
                </label>
                <select
                  id="chatbot-provider"
                  name="chatbot-provider"
                  value={draftSettings.provider}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      provider: e.target.value as ProviderId,
                    }))
                  }
                  className="w-full rounded-xl bg-surface-raised border border-border-subtle px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-primary"
                >
                  <option value="auto">
                    Server Auto ({serverStatus?.hasAnyServerKey ? `${serverStatus.defaultProvider} active` : 'Built-in Guide'})
                  </option>
                  <option value="gemini">Google Gemini (GEMINI_API_KEY)</option>
                  <option value="groq">Groq (Llama 3.3 / Mixtral)</option>
                  <option value="openai">OpenAI (GPT-4o / Mini)</option>
                  <option value="openrouter">OpenRouter (Free & Paid Models)</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="custom">Custom OpenAI-Compatible API</option>
                  <option value="built-in">Built-in Knowledge Guide Only</option>
                </select>
              </div>

              {draftSettings.provider !== 'built-in' && (
                <>
                  {draftSettings.provider === 'custom' && (
                    <div className="space-y-1">
                      <label htmlFor="chatbot-baseurl" className="block font-semibold text-text-secondary">
                        Custom Base URL (https://)
                      </label>
                      <input
                        id="chatbot-baseurl"
                        name="chatbot-baseurl"
                        type="url"
                        value={draftSettings.customBaseUrl}
                        onChange={(e) =>
                          setDraftSettings((prev) => ({ ...prev, customBaseUrl: e.target.value }))
                        }
                        placeholder="https://api.together.xyz/v1"
                        className="w-full rounded-xl bg-surface-raised border border-border-subtle px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label htmlFor="chatbot-apikey" className="block font-semibold text-text-secondary">
                      API Key {draftSettings.provider === 'auto' ? '(Optional Override)' : ''}
                    </label>
                    <input
                      id="chatbot-apikey"
                      name="chatbot-apikey"
                      type="password"
                      autoComplete="off"
                      value={draftSettings.apiKey}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({ ...prev, apiKey: e.target.value }))
                      }
                      placeholder={
                        draftSettings.provider === 'auto'
                          ? 'Leave blank to use server key / built-in guide'
                          : 'Paste your API key here'
                      }
                      className="w-full rounded-xl bg-surface-raised border border-border-subtle px-3 py-2 text-xs font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="chatbot-model" className="block font-semibold text-text-secondary">
                      Model Override (Optional)
                    </label>
                    <input
                      id="chatbot-model"
                      name="chatbot-model"
                      type="text"
                      value={draftSettings.model}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({ ...prev, model: e.target.value }))
                      }
                      placeholder={
                        PROVIDER_MODELS[draftSettings.provider] || 'Auto default model'
                      }
                      className="w-full rounded-xl bg-surface-raised border border-border-subtle px-3 py-2 text-xs font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
                    />
                    <p className="text-[10px] text-text-muted">
                      Leave blank to use default ({PROVIDER_MODELS[draftSettings.provider] || 'auto'}).
                    </p>
                  </div>
                </>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-btn-glow hover:bg-primary-hover transition-colors"
                >
                  {settingsSavedNotice ? <Check size={14} /> : <ShieldCheck size={14} />}
                  {settingsSavedNotice ? 'Saved!' : 'Save Provider Settings'}
                </button>
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="rounded-xl border border-border-subtle bg-surface-raised px-3 py-2 text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
                >
                  Reset
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Messages */}
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[260px]"
              >
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex flex-col gap-1.5',
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[90%] rounded-2xl px-3.5 py-2.5 border',
                        msg.role === 'user'
                          ? 'bg-primary text-btn-glow border-primary/40 rounded-br-sm font-medium'
                          : 'bg-surface-raised/90 text-text-secondary border-border-glass rounded-bl-sm'
                      )}
                    >
                      {msg.role === 'user' ? (
                        <p className="text-[13px] leading-relaxed break-words">{msg.content}</p>
                      ) : (
                        renderFormattedText(msg.content)
                      )}
                    </div>

                    {msg.role === 'assistant' &&
                      msg.suggestedLinks &&
                      msg.suggestedLinks.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 max-w-[92%]">
                          {msg.suggestedLinks.map((lnk) => (
                            <Link
                              key={lnk.href}
                              href={lnk.href}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 transition-colors"
                            >
                              <span>{lnk.label}</span>
                              <ArrowRight size={11} />
                            </Link>
                          ))}
                        </div>
                      )}

                    {msg.role === 'assistant' && msg.fallbackReason && (
                      <p className="text-[10px] font-mono text-text-muted px-1">
                        {msg.fallbackReason}
                      </p>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="flex items-start">
                    <div className="rounded-2xl rounded-bl-sm bg-surface-raised border border-border-glass px-3.5 py-2.5 text-xs text-text-muted flex items-center gap-2">
                      <span className="size-2 rounded-full bg-primary animate-pulse" />
                      <span>Thinking...</span>
                    </div>
                  </div>
                )}

                {errorBanner && (
                  <div className="rounded-xl border border-risk-high/35 bg-risk-high/10 px-3 py-2.5 text-xs text-risk-high space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle size={14} className="shrink-0 mt-0.5" />
                      <span className="break-words">{errorBanner}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pl-5">
                      <button
                        type="button"
                        onClick={() => setShowSettings(true)}
                        className="rounded-lg border border-risk-high/30 bg-surface px-2 py-1 text-[11px] font-semibold text-text-primary hover:bg-surface-raised transition-colors"
                      >
                        Check API Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const builtInOnly: SavedApiSettings = {
                            ...settings,
                            provider: 'built-in',
                          };
                          setSettings(builtInOnly);
                          setDraftSettings(builtInOnly);
                          try {
                            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(builtInOnly));
                          } catch {
                            /* ignore */
                          }
                          setErrorBanner(null);
                        }}
                        className="rounded-lg border border-primary/35 bg-primary/15 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/25 transition-colors"
                      >
                        Use Built-in Guide
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Starter Prompts */}
              {messages.length <= 2 && (
                <div className="px-4 pb-2 flex flex-wrap gap-1.5 shrink-0">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => sendMessage(prompt)}
                      className="text-left rounded-full border border-border-glass bg-surface-raised/80 hover:border-primary/45 hover:text-primary px-2.5 py-1 text-[11px] text-text-secondary transition-colors disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {/* Input Form */}
              <form
                onSubmit={handleSubmit}
                className="p-3 border-t border-border-glass bg-surface-raised/60 flex items-center gap-2 shrink-0"
              >
                <label htmlFor="chatbot-message-input" className="sr-only">
                  Ask CyberShield Assistant
                </label>
                <input
                  id="chatbot-message-input"
                  name="chatbot-message-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about any scanner or feature..."
                  maxLength={2000}
                  disabled={loading}
                  className="flex-1 min-w-0 rounded-xl bg-surface border border-border-subtle px-3.5 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send chat message"
                  className="size-9 rounded-xl bg-primary text-btn-glow flex items-center justify-center shrink-0 hover:bg-primary-hover transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Send size={15} />
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Minimize CyberShield Assistant' : 'Open CyberShield Assistant'}
        className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-xs sm:text-sm font-bold text-btn-glow shadow-glass hover:bg-primary-hover transition-all duration-200 border border-primary-bright/40"
      >
        <Bot size={18} />
        <span>{open ? 'Hide Assistant' : 'Ask CyberShield AI'}</span>
      </button>
    </div>
  );
}
