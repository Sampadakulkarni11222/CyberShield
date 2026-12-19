'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Globe, Shield, RefreshCw, AlertCircle, CheckCircle, ExternalLink,
  ArrowRight, Terminal, Lock, Cpu, Network, Check, ShieldAlert, QrCode
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { ScanResultPanel } from '@/components/scanner/ScanResultPanel';
import { QrScannerModal } from '@/components/scanner/QrScannerModal';
import { useAppState, useRefreshAppState } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { ScanRecord } from '@/types';
import { generateScanId } from '@/lib/utils';
import { ShieldMatrixIllustration } from '@/components/ui/CyberGraphics';

function UrlScannerContent() {
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState('');
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'done'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentResult, setCurrentResult] = useState<ScanRecord | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const { scans } = useAppState();
  const refreshState = useRefreshAppState();
  const { user } = useAuth();
  const toast = useToast();
  const searchParams = useSearchParams();

  // Handle URL query parameter if passed from home landing page or dashboard
  useEffect(() => {
    const q = searchParams.get('q');
    const id = searchParams.get('id');
    if (id) {
      const match = scans.find((s) => s.id === id);
      if (match) {
        setUrlInput(match.target);
        setCurrentResult(match);
        setScanState('done');
      }
    } else if (q) {
      setUrlInput(q);
      executeScan(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const validateUrl = (url: string) => {
    if (!url.trim()) {
      return 'Please enter a URL to inspect.';
    }
    if (!/^https?:\/\//i.test(url.trim())) {
      return 'Please include protocol (e.g., https://example.com).';
    }
    return '';
  };

  const executeScan = async (targetUrl: string) => {
    const err = validateUrl(targetUrl);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setScanState('scanning');
    setScanProgress(20);

    const interval = setInterval(() => {
      setScanProgress((prev) => (prev >= 85 ? 85 : prev + 15));
    }, 150);

    try {
      const res = await fetch('/api/scans/url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json();
      clearInterval(interval);
      setScanProgress(100);

      if (!res.ok || !data.scan) {
        setError(data.error || 'URL inspection failed.');
        setScanState('idle');
        return;
      }

      setCurrentResult(data.scan);
      setScanState('done');
      if (data.saved) await refreshState();
      toast('info', 'Inspection Completed', `Verdict: ${data.scan.verdictTitle}`);
    } catch {
      clearInterval(interval);
      setError('Failed to connect to inspection backend.');
      setScanState('idle');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeScan(urlInput);
  };

  const handleReset = () => {
    setUrlInput('');
    setError('');
    setScanState('idle');
    setScanProgress(0);
    setCurrentResult(null);
  };

  const sampleUrls = [
    {
      label: 'Fake PayPal Login',
      tag: '🔴 DANGEROUS TRAP',
      color: 'text-risk-high border-risk-high/30 bg-risk-high/10',
      url: 'https://secure-login.paypal-verification-auth88.com/update-billing'
    },
    {
      label: 'Official GitHub Website',
      tag: '🟢 SAFE & VERIFIED',
      color: 'text-risk-low border-risk-low/30 bg-risk-low/10',
      url: 'https://docs.github.com/en/rest/reference/security-advisories'
    },
    {
      label: 'Fake Delivery SMS Link',
      tag: '🟡 SUSPICIOUS',
      color: 'text-risk-medium border-risk-medium/30 bg-risk-medium/10',
      url: 'https://cdn-update.package-delivery-gateway.info/track?id=99281'
    },
  ];

  const scanChecklist = [
    { label: 'DNS routing & WHOIS age', done: scanProgress >= 30 },
    { label: 'TLS x509 issuer verification', done: scanProgress >= 55 },
    { label: 'Levenshtein brand typosquatting', done: scanProgress >= 75 },
    { label: 'Form password-harvesting telemetry', done: scanProgress >= 90 },
  ];

  const content = (
    <div className="space-y-6">
      <PageHeader
        title="URL & Website Pre-Open Inspector"
        subtitle="Safely inspect suspicious links, fake login portals, and typosquatting domains before navigating."
      />

      <DemoBanner message="Pre-Open URL analysis uses heuristic pattern matching and domain telemetry. Submissions are never opened in your local browser." />

      {/* Input Box Card with High-Tech Framing */}
      <div className="cyber-card p-6 relative overflow-hidden">
        {/* Top subtle scan line if scanning */}
        {scanState === 'scanning' && (
          <div className="absolute inset-0 pointer-events-none scan-active" />
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="url-input" className="text-xs font-mono font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
                <Globe size={14} className="text-primary" />
                Target Web Address (URL)
              </label>
              <span className="text-[10px] font-mono text-text-muted flex items-center gap-1">
                <Lock size={11} className="text-primary" />
                Air-gapped Heuristic Inspection
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted">
                  <Terminal size={16} />
                </div>
                <input
                  id="url-input"
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example-suspicious-portal.com/login"
                  disabled={scanState === 'scanning'}
                  className={`w-full rounded-xl bg-surface-raised border text-text-primary text-xs sm:text-sm h-12 pl-11 pr-4 font-mono focus:outline-none transition-all ${
                    error
                      ? 'border-risk-high/60 ring-1 ring-risk-high/30'
                      : 'border-border-glass focus:border-primary/50 focus:ring-1 focus:ring-primary/40'
                  }`}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setQrModalOpen(true)}
                  leftIcon={<QrCode size={16} className="text-primary" />}
                  className="h-12 px-4 whitespace-nowrap border-primary/40 hover:border-primary flex-1 sm:flex-initial"
                >
                  Scan QR
                </Button>
                <Button
                  type="submit"
                  loading={scanState === 'scanning'}
                  leftIcon={<Shield size={16} />}
                  className="h-12 px-6 whitespace-nowrap btn-glow flex-1 sm:flex-initial"
                >
                  Inspect URL
                </Button>
                {(urlInput || scanState === 'done') && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleReset}
                    className="h-12 px-3 text-text-muted hover:text-text-primary"
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
            {error && <p className="text-xs text-risk-high font-mono mt-1">{error}</p>}
          </div>

          {/* Quick Demonstration Samples */}
          <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-text-muted font-mono uppercase text-[10px] font-bold">Quick Samples:</span>
            {sampleUrls.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setUrlInput(sample.url);
                  executeScan(sample.url);
                }}
                className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-raised border border-border-glass hover:border-primary/40 text-text-secondary hover:text-text-primary transition-all text-[11px] font-mono flex items-center gap-1.5 group"
              >
                <span>{sample.label}</span>
                <span className={`text-[9px] px-1 py-0.2 rounded border font-bold ${sample.color}`}>
                  {sample.tag}
                </span>
              </button>
            ))}
          </div>

          {/* Interactive Scanning HUD */}
          {scanState === 'scanning' && (
            <div className="mt-6 pt-6 border-t border-border-glass space-y-4 animate-fade-in">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-text-muted flex items-center gap-2">
                  <div className="size-2 rounded-full bg-primary animate-ping-slow" />
                  Correlating threat vectors & TLS certificate chain…
                </span>
                <span className="text-primary font-bold">{scanProgress}%</span>
              </div>

              {/* Glowing progress bar */}
              <div className="h-2.5 bg-surface rounded-full overflow-hidden p-0.5 border border-border-glass">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${scanProgress}%`,
                    background: 'linear-gradient(90deg, rgb(var(--primary-rgb)), rgb(var(--secondary-rgb)))',
                    boxShadow: '0 0 12px rgb(var(--primary-rgb) / 0.6)',
                  }}
                />
              </div>

              {/* Real-time scan steps checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                {scanChecklist.map((step, idx) => (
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
        </form>
      </div>

      {/* Result Section */}
      {scanState === 'done' && currentResult && (
        <ScanResultPanel
          scan={currentResult}
          onReset={handleReset}
          isGuest={!user}
        />
      )}

      <QrScannerModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        onDecodedUrl={(decoded) => {
          if (/^https?:\/\//i.test(decoded)) {
            setUrlInput(decoded);
            setQrModalOpen(false);
            executeScan(decoded);
          }
        }}
      />
    </div>
  );

  return <AppShell>{content}</AppShell>;
}

function UrlScannerFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-text-muted font-mono">Loading scanner…</p>
      </div>
    </div>
  );
}

export default function UrlScannerPage() {
  return (
    <Suspense fallback={<UrlScannerFallback />}>
      <UrlScannerContent />
    </Suspense>
  );
}
