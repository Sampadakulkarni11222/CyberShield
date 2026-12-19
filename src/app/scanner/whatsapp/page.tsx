'use client';

import React, { useState } from 'react';
import {
  MessageSquare, Link as LinkIcon, Shield, AlertTriangle, CheckCircle,
  RefreshCw, Copy, Clipboard, Terminal, Lock, Check, ShieldAlert, Zap
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { ScanResultPanel } from '@/components/scanner/ScanResultPanel';
import { useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { ScanRecord } from '@/types';
import { generateScanId } from '@/lib/utils';

export default function WhatsAppScannerPage() {
  const [activeTab, setActiveTab] = useState<'message' | 'link'>('message');
  const [messageText, setMessageText] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [error, setError] = useState('');
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'done'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentResult, setCurrentResult] = useState<ScanRecord | null>(null);

  const refreshState = useRefreshAppState();
  const toast = useToast();

  const handlePaste = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        const text = await navigator.clipboard.readText();
        if (activeTab === 'message') setMessageText(text);
        else setLinkInput(text);
        toast('info', 'Pasted from Clipboard', 'Content ready for inspection.');
      }
    } catch {
      toast('warning', 'Clipboard Access', 'Please paste using Ctrl+V / Cmd+V directly.');
    }
  };

  const loadSample = () => {
    if (activeTab === 'message') {
      setMessageText(
        'Congratulations! Claim your $500 Amazon Gift Card by verifying your phone number now: http://amazon-promo-giftcard-claim.vercel.app/verify'
      );
    } else {
      setLinkInput('http://amazon-promo-giftcard-claim.vercel.app/verify');
    }
    setError('');
  };

  const executeAnalysis = async () => {
    const val = activeTab === 'message' ? messageText.trim() : linkInput.trim();
    if (!val) {
      setError(activeTab === 'message' ? 'Please paste the WhatsApp message text.' : 'Please enter the URL.');
      return;
    }
    setError('');
    setScanState('scanning');
    setScanProgress(20);

    const interval = setInterval(() => {
      setScanProgress((p) => (p >= 85 ? 85 : p + 20));
    }, 150);

    try {
      const res = await fetch('/api/scans/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: activeTab, content: val }),
      });
      const data = await res.json();
      clearInterval(interval);
      setScanProgress(100);

      if (!res.ok || !data.scan) {
        setError(data.error || 'WhatsApp inspection failed.');
        setScanState('idle');
        return;
      }

      setCurrentResult(data.scan);
      setScanState('done');
      await refreshState();
      toast('info', 'WhatsApp Inspection Complete', `Verdict: ${data.scan.verdictTitle}`);
    } catch {
      clearInterval(interval);
      setError('Failed to connect to WhatsApp inspection service.');
      setScanState('idle');
    }
  };

  const handleReset = () => {
    setMessageText('');
    setLinkInput('');
    setError('');
    setScanState('idle');
    setScanProgress(0);
    setCurrentResult(null);
  };

  const scanSteps = [
    { label: 'Hyperlink extraction & URL-shortener unpacking', done: scanProgress >= 25 },
    { label: 'Viral forwarding loop & spam chain correlation', done: scanProgress >= 50 },
    { label: 'Carrier gift-card & prize-bait pattern match', done: scanProgress >= 75 },
    { label: 'OTP credential theft signature assessment', done: scanProgress >= 90 },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="WhatsApp Message & Link Pre-Open Guard"
          subtitle="Inspect suspicious forwarded messages, gift card giveaways, and OTP verification traps before opening."
        />

        <DemoBanner message="Privacy Notice: CyberShield does NOT tap or intercept mobile chats. Analysis runs strictly on text or links you manually submit for pre-open evaluation." />

        <div className="cyber-card p-6 relative overflow-hidden">
          {scanState === 'scanning' && (
            <div className="absolute inset-0 pointer-events-none scan-active" />
          )}

          {/* Mode Switcher Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-glass pb-4 mb-5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('message');
                  handleReset();
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold font-mono flex items-center gap-2 transition-all ${
                  activeTab === 'message'
                    ? 'bg-primary/15 text-primary border border-primary/30 shadow-glow'
                    : 'text-text-muted hover:text-text-primary hover:bg-surface-raised'
                }`}
              >
                <MessageSquare size={14} />
                Message Text Mode
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('link');
                  handleReset();
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold font-mono flex items-center gap-2 transition-all ${
                  activeTab === 'link'
                    ? 'bg-primary/15 text-primary border border-primary/30 shadow-glow'
                    : 'text-text-muted hover:text-text-primary hover:bg-surface-raised'
                }`}
              >
                <LinkIcon size={14} />
                Shared Link Mode
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handlePaste} leftIcon={<Clipboard size={13} />} className="text-xs">
                Paste
              </Button>
              <button
                type="button"
                onClick={loadSample}
                className="px-2.5 py-1.5 rounded-lg bg-risk-high/10 border border-risk-high/30 hover:border-risk-high/60 text-risk-high text-xs font-mono transition-all flex items-center gap-1.5"
              >
                <span>Sample Scam</span>
                <span className="text-[9px] bg-risk-high/20 px-1 py-0.2 rounded font-bold">THREAT</span>
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeAnalysis();
            }}
            className="space-y-4"
          >
            {activeTab === 'message' ? (
              <Textarea
                label="Forwarded or Received WhatsApp Message Text"
                placeholder="Paste the suspicious message text here. Embedded links will be automatically extracted and checked..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                error={error}
                disabled={scanState === 'scanning'}
                rows={4}
                required
              />
            ) : (
              <Input
                label="WhatsApp Shared Link / URL"
                placeholder="https://chat-group-invite.live/join or short link"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                error={error}
                disabled={scanState === 'scanning'}
                required
              />
            )}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-[11px] font-mono text-text-muted">
                Tip: Scammers promise free supermarket gift cards or carrier data in exchange for forwarding to 5 groups.
              </span>
              <div className="flex items-center gap-2">
                {(messageText || linkInput || scanState === 'done') && (
                  <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                    Clear
                  </Button>
                )}
                <Button type="submit" loading={scanState === 'scanning'} leftIcon={<Shield size={16} />} className="btn-glow">
                  {activeTab === 'message' ? 'Inspect Message' : 'Inspect Link'}
                </Button>
              </div>
            </div>
          </form>

          {/* Live Scanning Checklist HUD */}
          {scanState === 'scanning' && (
            <div className="mt-6 pt-6 border-t border-border-glass space-y-4 animate-fade-in">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-text-muted flex items-center gap-2">
                  <div className="size-2 rounded-full bg-primary animate-ping-slow" />
                  Correlating viral broadcast signatures & phone verification lures…
                </span>
                <span className="text-primary font-bold">{scanProgress}%</span>
              </div>

              <div className="h-2 bg-surface rounded-full overflow-hidden p-0.5 border border-border-glass">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${scanProgress}%`,
                    background: 'linear-gradient(90deg, #5EEAD4, #60A5FA)',
                    boxShadow: '0 0 12px rgba(94,234,212,0.6)',
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                {scanSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-2 p-2 rounded-lg text-[11px] font-mono transition-all ${
                      step.done
                        ? 'bg-primary/10 border border-primary/20 text-primary'
                        : 'bg-surface/40 border border-border-glass/40 text-text-muted'
                    }`}
                  >
                    <div className={`size-4 rounded-full flex items-center justify-center shrink-0 ${
                      step.done ? 'bg-primary text-background' : 'border border-border-glass'
                    }`}>
                      {step.done ? <Check size={10} strokeWidth={3} /> : <span className="size-1 rounded-full bg-text-muted" />}
                    </div>
                    <span>{step.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {scanState === 'done' && currentResult && (
          <ScanResultPanel scan={currentResult} onReset={handleReset} />
        )}
      </div>
    </AppShell>
  );
}
