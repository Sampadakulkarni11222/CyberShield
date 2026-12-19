'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldAlert, ShieldX, ArrowLeft, AlertTriangle, ShieldCheck, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/lib/toast';

export default function BrowserWarningInterstitialPage() {
  const router = useRouter();
  const toast = useToast();

  const handleReturnToSafety = async () => {
    try {
      await fetch('/api/browser-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://secure-login.paypal-verification-auth88.com/update-billing',
          actionTaken: 'returned_to_safety',
        }),
      });
    } catch { /* ignore */ }
    toast('success', 'Protected', 'Safe return logged and returned to dashboard.');
    router.push('/dashboard');
  };

  const handleProceedUnsafe = async () => {
    try {
      await fetch('/api/browser-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://secure-login.paypal-verification-auth88.com/update-billing',
          actionTaken: 'bypassed',
        }),
      });
    } catch { /* ignore */ }
    toast('warning', 'Override Recorded', 'Security override event logged to backend telemetry.');
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 text-text-primary">
      <div className="max-w-2xl w-full bg-surface-raised border border-risk-high/40 rounded-2xl shadow-2xl p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-3 text-risk-high">
          <div className="size-12 rounded-xl bg-risk-high/15 border border-risk-high/30 flex items-center justify-center shrink-0">
            <ShieldX size={28} />
          </div>
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-risk-high font-bold block">
              CyberShield Active Threat Block
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-text-primary">
              Deceptive Phishing Destination Blocked
            </h1>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface border border-border-glass text-xs space-y-2">
          <p className="text-text-muted">Target URL intercepted before navigation:</p>
          <p className="font-mono text-risk-high break-all font-semibold bg-surface-raised p-2 rounded border border-border-subtle">
            https://secure-login.paypal-verification-auth88.com/update-billing
          </p>
          <p className="text-text-secondary leading-relaxed pt-1">
            This domain was registered less than 48 hours ago and impersonates PayPal financial authentication services to harvest bank account credentials and one-time passwords.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">Forensic Indicators Detected:</h3>
          <ul className="space-y-2 text-xs text-text-secondary">
            <li className="flex items-start gap-2">
              <span className="size-1.5 rounded-full bg-risk-high shrink-0 mt-1.5" />
              <span><strong>Brand Typosquatting:</strong> Unauthorized second-level domain hosting brand trademarks.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="size-1.5 rounded-full bg-risk-high shrink-0 mt-1.5" />
              <span><strong>Exfiltration Scripts:</strong> Form action connects directly to an unverified third-party Telegram bot token endpoint.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="size-1.5 rounded-full bg-risk-high shrink-0 mt-1.5" />
              <span><strong>High-Risk ASN:</strong> Server originates from AS49505 with active bulletproof hosting signatures.</span>
            </li>
          </ul>
        </div>

        <div className="pt-4 border-t border-border-glass flex flex-col sm:flex-row items-center justify-between gap-4">
          <Button
            variant="primary"
            size="lg"
            onClick={handleReturnToSafety}
            leftIcon={<ArrowLeft size={16} />}
            className="w-full sm:w-auto"
          >
            Return to Safety (Recommended)
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleProceedUnsafe}
            className="text-text-muted hover:text-risk-high text-xs"
          >
            I understand the risk — Continue anyway (Demo)
          </Button>
        </div>

        <p className="text-[11px] text-text-muted text-center leading-relaxed">
          Prototype demonstration mode: CyberShield browser extension protects endpoints before TCP handshakes initiate.
        </p>
      </div>
    </div>
  );
}

