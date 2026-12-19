'use client';

import React, { useState } from 'react';
import {
  Mail, Shield, AlertTriangle, CheckCircle, FileText, Upload, RefreshCw,
  Terminal, Lock, Check, ShieldAlert, Cpu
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

export default function EmailScannerPage() {
  const [sender, setSender] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [emlFileName, setEmlFileName] = useState('');
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'done'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentResult, setCurrentResult] = useState<ScanRecord | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [rawEml, setRawEml] = useState<string>('');
  const refreshState = useRefreshAppState();
  const toast = useToast();

  const handleEmlUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEmlFileName(file.name);
      try {
        const text = await file.text();
        setRawEml(text);
        const fromMatch = text.match(/^From:\s*(.+)$/im);
        const subjMatch = text.match(/^Subject:\s*(.+)$/im);
        const splitIdx = text.search(/\r?\n\r?\n/);
        if (fromMatch || subjMatch) {
          setSender(fromMatch ? fromMatch[1].trim() : 'unknown@sender.eml');
          setSubject(subjMatch ? subjMatch[1].trim() : file.name);
          setBody(splitIdx >= 0 ? text.slice(splitIdx).trim().slice(0, 4000) : text.slice(0, 4000));
          toast('info', 'EML File Parsed', `Extracted real RFC-822 headers and body from ${file.name}`);
          return;
        }
      } catch {
        /* fallback below */
      }
      setSender('accounting-officer@internal-cfo-corp.net');
      setSubject('Urgent: Wire Transfer Approval Needed - Invoice #INV-882910');
      setBody(
        'David Vance here. I am currently in a confidential executive board session with strict NDAs. We must authorize wire invoice #INV-882910 for $48,500 immediately to avoid contractual default. Please review document at: https://tinyurl.com/invoice-doc-review-991'
      );
      toast('info', 'File Loaded', `Loaded sample headers for ${file.name}`);
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!sender.trim()) errs.sender = 'Sender address or header is required.';
    if (!subject.trim()) errs.subject = 'Subject line is required.';
    if (!body.trim()) errs.body = 'Email body text is required.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const executeAnalysis = async () => {
    if (!validate()) return;

    setScanState('scanning');
    setScanProgress(20);

    const interval = setInterval(() => {
      setScanProgress((p) => (p >= 85 ? 85 : p + 20));
    }, 150);

    try {
      const res = await fetch('/api/scans/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender, subject, body, rawEml }),
      });
      const data = await res.json();
      clearInterval(interval);
      setScanProgress(100);

      if (!res.ok || !data.scan) {
        toast('error', 'Email Scan Failed', data.error || 'Could not inspect email.');
        setScanState('idle');
        return;
      }

      setCurrentResult(data.scan);
      setScanState('done');
      await refreshState();
      toast('info', 'Email Analysis Complete', `Verdict: ${data.scan.verdictTitle}`);
    } catch {
      clearInterval(interval);
      toast('error', 'Network Error', 'Failed to reach backend scanner.');
      setScanState('idle');
    }
  };

  const loadBecSample = () => {
    setSender('"David Vance (CEO)" <exec-board@internal-cfo-corp.net>');
    setSubject('URGENT: Executive Wire Transfer Authorization #INV-9921');
    setBody(
      'Hello team, I am currently in a closed board meeting with investors. I need you to initiate a priority wire transfer of $68,400 to the attached vendor escrow account today. Do not call my cell as I cannot answer. Access invoice authorization here: https://tinyurl.com/invoice-doc-review-991'
    );
    setEmlFileName('');
    setErrors({});
  };

  const handleReset = () => {
    setSender('');
    setSubject('');
    setBody('');
    setEmlFileName('');
    setErrors({});
    setScanState('idle');
    setScanProgress(0);
    setCurrentResult(null);
  };

  const scanSteps = [
    { label: 'RFC-822 header & envelope address parsing', done: scanProgress >= 25 },
    { label: 'SPF, DKIM & DMARC cryptographic validation', done: scanProgress >= 50 },
    { label: 'Embedded URL reputation & redirection tracing', done: scanProgress >= 75 },
    { label: 'Psychological coercion & financial lure scoring', done: scanProgress >= 90 },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Email Phishing & BEC Detection Engine"
          subtitle="Detect sender spoofing, authentication failures, and Business Email Compromise lures before replying or clicking."
        />

        <DemoBanner message="Evaluates email headers, SPF/DKIM authentication, embedded hyperlinks, and psychological coercion markers in demonstration mode." />

        <div className="cyber-card p-6 relative overflow-hidden">
          {scanState === 'scanning' && (
            <div className="absolute inset-0 pointer-events-none scan-active" />
          )}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 mb-5 border-b border-border-glass">
            <div>
              <div className="flex items-center gap-2">
                <Mail size={16} className="text-secondary" />
                <h3 className="text-sm font-bold text-text-primary">Email Inspection Form</h3>
              </div>
              <p className="text-xs text-text-muted mt-0.5 font-mono">
                Inspect raw headers, sender authenticity, and embedded link lures
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-glass bg-surface hover:bg-surface-raised cursor-pointer text-xs font-mono text-text-secondary hover:text-text-primary transition-all shadow-glass-sm">
                <Upload size={13} className="text-primary" />
                <span>Upload .eml File</span>
                <input type="file" accept=".eml" onChange={handleEmlUpload} className="hidden" />
              </label>
              <button
                type="button"
                onClick={loadBecSample}
                className="px-3 py-1.5 rounded-lg bg-risk-high/10 border border-risk-high/30 hover:border-risk-high/60 text-risk-high text-xs font-mono transition-all flex items-center gap-1.5"
              >
                <span>Load BEC Sample</span>
                <span className="text-[9px] bg-risk-high/20 px-1 py-0.2 rounded font-bold">THREAT</span>
              </button>
            </div>
          </div>

          {emlFileName && (
            <div className="mb-4 p-3 rounded-xl bg-surface-raised border border-border-glass flex items-center justify-between text-xs font-mono">
              <span className="text-primary font-bold truncate">Attached file: {emlFileName}</span>
              <button onClick={() => setEmlFileName('')} className="text-text-muted hover:text-risk-high text-[11px]">
                Remove
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeAnalysis();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Sender 'From' Header or Email"
                placeholder="CEO Name <executive@external-lookalike.com>"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                error={errors.sender}
                disabled={scanState === 'scanning'}
                required
              />
              <Input
                label="Email Subject Line"
                placeholder="Urgent Wire Transfer Authorization #INV-9021"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                error={errors.subject}
                disabled={scanState === 'scanning'}
                required
              />
            </div>

            <Textarea
              label="Email Body Content & Extracted Text"
              placeholder="Paste raw email body or message text including any embedded links..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              error={errors.body}
              disabled={scanState === 'scanning'}
              rows={5}
              required
            />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-[11px] font-mono text-text-muted">
                Multi-signal heuristic correlation applied to avoid false positives on benign phrases.
              </span>
              <div className="flex items-center gap-2">
                {(sender || subject || body || scanState === 'done') && (
                  <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                    Clear
                  </Button>
                )}
                <Button type="submit" loading={scanState === 'scanning'} leftIcon={<Shield size={16} />} className="btn-glow">
                  Inspect Email
                </Button>
              </div>
            </div>
          </form>

          {/* Live Scanning Checklist HUD */}
          {scanState === 'scanning' && (
            <div className="mt-6 pt-6 border-t border-border-glass space-y-4 animate-fade-in">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-text-muted flex items-center gap-2">
                  <div className="size-2 rounded-full bg-secondary animate-ping-slow" />
                  Correlating SPF/DMARC headers & linguistic coercion markers…
                </span>
                <span className="text-secondary font-bold">{scanProgress}%</span>
              </div>

              <div className="h-2 bg-surface rounded-full overflow-hidden p-0.5 border border-border-glass">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${scanProgress}%`,
                    background: 'linear-gradient(90deg, #60A5FA, #5EEAD4)',
                    boxShadow: '0 0 12px rgba(96,165,250,0.6)',
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                {scanSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-2 p-2 rounded-lg text-[11px] font-mono transition-all ${
                      step.done
                        ? 'bg-secondary/10 border border-secondary/20 text-secondary'
                        : 'bg-surface/40 border border-border-glass/40 text-text-muted'
                    }`}
                  >
                    <div className={`size-4 rounded-full flex items-center justify-center shrink-0 ${
                      step.done ? 'bg-secondary text-background' : 'border border-border-glass'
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
