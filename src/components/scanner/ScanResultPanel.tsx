'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import Link from 'next/link';
import {
  ShieldAlert, ShieldCheck, ShieldX, ShieldQuestion,
  AlertTriangle, CheckCircle, ExternalLink, RefreshCw,
  Bookmark, ChevronDown, ChevronUp, Copy, Check, Info, FileText,
  Activity, Terminal, Database, Lock, Eye, Network, Shield,
  Lightbulb, AlertCircle, ArrowRight, UserCheck, Flag
} from 'lucide-react';
import { RiskBadge, StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Textarea } from '@/components/ui/Input';
import { ScanRecord, RiskLevel } from '@/types';
import { formatDate, getScanCategoryLabel } from '@/lib/utils';
import { useToast } from '@/lib/toast';
import { useAppDispatch, useAppState, useRefreshAppState } from '@/lib/store';
import { ThreatScoreGauge } from '@/components/ui/CyberGraphics';

interface ScanResultPanelProps {
  scan: ScanRecord;
  onReset?: () => void;
  isGuest?: boolean;
}

export function ScanResultPanel({ scan, onReset, isGuest = false }: ScanResultPanelProps) {
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedManual, setSavedManual] = useState(false);
  const [fpOpen, setFpOpen] = useState(false);
  const [fpReason, setFpReason] = useState('');
  const [fpSubmitting, setFpSubmitting] = useState(false);
  const [fpSubmitted, setFpSubmitted] = useState(Boolean(scan.reportedAsFalsePositive));
  // Default view mode respects saved Plain-English user preference
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'simple' | 'technical'>(
    user?.preferences?.plainEnglishMode === false ? 'technical' : 'simple'
  );
  const [hasManualViewOverride, setHasManualViewOverride] = useState(false);

  useEffect(() => {
    if (!hasManualViewOverride && user?.preferences) {
      setViewMode(user.preferences.plainEnglishMode ? 'simple' : 'technical');
    }
  }, [user?.preferences, hasManualViewOverride]);
  const [techTab, setTechTab] = useState<'indicators' | 'telemetry' | 'network'>('indicators');

  const toast = useToast();
  const dispatch = useAppDispatch();
  const { scans } = useAppState();
  const refreshState = useRefreshAppState();

  const saved = savedManual || scans.some((s) => s.id === scan.id);

  const handleCopyTarget = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(scan.target);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast('info', 'Target Copied', 'Target text copied to clipboard.');
    }
  };

  const handleSaveToHistory = () => {
    if (saved) return;
    dispatch({ type: 'ADD_SCAN', payload: scan });
    setSavedManual(true);
    toast('success', 'Saved to History', `Scan record ${scan.scanNumber} saved to database.`);
  };

  const handleSubmitFalsePositive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fpReason.trim()) return;
    setFpSubmitting(true);
    try {
      const res = await fetch('/api/false-positives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scanId: scan.id,
          target: scan.target,
          category: scan.category,
          originalClassification: scan.riskLevel,
          userExplanation: fpReason.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast('error', 'Appeal Failed', data.error || 'Could not submit false-positive report.');
      } else {
        setFpSubmitted(true);
        setFpOpen(false);
        setFpReason('');
        await refreshState();
        toast('success', 'Appeal Submitted', 'Your false-positive report has been queued for SOC analyst review.');
      }
    } catch {
      toast('error', 'Network Error', 'Failed to submit false-positive appeal.');
    } finally {
      setFpSubmitting(false);
    }
  };

  const isHighRisk = scan.riskLevel === 'high';
  const isInconclusive = scan.riskLevel === 'inconclusive';
  const isMediumRisk = scan.riskLevel === 'medium';

  // Plain-English Translations for non-technical users
  const getPlainEnglishSummary = () => {
    if (isHighRisk) {
      return {
        badge: 'DANGEROUS — DO NOT OPEN',
        title: 'This is a dangerous trap or fake link',
        meaning: 'Our inspection found signs that this item is pretending to be a legitimate service (like a bank or delivery service) in order to steal passwords, credit card info, or download malicious software to your device.',
        urgency: 'high',
        actionLabel: 'Immediate Action: Close and avoid this link',
      };
    }
    if (isMediumRisk) {
      return {
        badge: 'SUSPICIOUS — BE CAREFUL',
        title: 'This item looks suspicious or unverified',
        meaning: 'This website or file has low trustworthiness, was created very recently, or uses misleading phrasing. We cannot verify it as safe, so proceed with extreme caution.',
        urgency: 'medium',
        actionLabel: 'Caution: Do not provide sensitive info',
      };
    }
    if (isInconclusive) {
      return {
        badge: 'UNCONFIRMED — PROCEED WITH CAUTION',
        title: 'Safety could not be 100% verified',
        meaning: 'The server or file blocked automated inspection. Never assume an unconfirmed link is safe just because an error occurred. Verify with the sender directly.',
        urgency: 'inconclusive',
        actionLabel: 'Verify directly with the sender',
      };
    }
    return {
      badge: 'SAFE — LOOKS LEGITIMATE',
      title: 'This link appears safe and verified',
      meaning: 'Our inspection verified the official web address and security certificates. No known phishing tricks, scam patterns, or malicious macros were found.',
      urgency: 'low',
      actionLabel: 'Safe to open under normal security habits',
    };
  };

  const plainInfo = getPlainEnglishSummary();
  const showAutoWarnBanner = isHighRisk && (user?.preferences?.autoWarnHighRisk ?? true);

  return (
    <div className="space-y-6 animate-fade-up">
      {showAutoWarnBanner && (
        <div
          role="alert"
          className="rounded-xl border border-risk-high/50 bg-risk-high/15 px-4 py-3 flex items-start gap-3 text-xs text-risk-high shadow-glow-crimson"
        >
          <ShieldAlert size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Automatic High-Risk Warning Enabled: Do Not Open or Trust This Item</p>
            <p className="text-text-secondary mt-0.5">
              This warning banner is shown because Automatic High-Risk Warning is turned on in your Profile Preferences.
            </p>
          </div>
        </div>
      )}
      {/* ============================================================
          MAIN VERDICT HERO CARD (Designed for EVERYONE to understand)
          ============================================================ */}
      <div
        className={`relative rounded-2xl border p-6 overflow-hidden transition-all duration-300 ${isHighRisk
          ? 'bg-risk-high/10 border-risk-high/40 shadow-glow-crimson'
          : isMediumRisk
            ? 'bg-risk-medium/10 border-risk-medium/40'
            : isInconclusive
              ? 'bg-risk-inconclusive/10 border-risk-inconclusive/40'
              : 'bg-risk-low/10 border-risk-low/40 shadow-glow-emerald'
          }`}
      >
        <div className="relative flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Left Column: Clear Plain-English Verdict */}
          <div className="flex-1 space-y-3 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-mono font-bold border flex items-center gap-1.5 ${isHighRisk
                  ? 'bg-risk-high/20 text-risk-high border-risk-high/40'
                  : isMediumRisk
                    ? 'bg-risk-medium/20 text-risk-medium border-risk-medium/40'
                    : isInconclusive
                      ? 'bg-risk-inconclusive/20 text-text-primary border-risk-inconclusive/40'
                      : 'bg-risk-low/20 text-risk-low border-risk-low/40'
                  }`}
              >
                {isHighRisk && <ShieldX size={14} className="animate-pulse" />}
                {isMediumRisk && <AlertTriangle size={14} />}
                {isInconclusive && <ShieldQuestion size={14} />}
                {!isHighRisk && !isMediumRisk && !isInconclusive && <ShieldCheck size={14} />}
                {plainInfo.badge}
              </span>

              <span className="text-xs font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                {scan.scanNumber}
              </span>

              <span className="text-[11px] text-text-muted font-mono">
                {formatDate(scan.timestamp)}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-text-primary tracking-tight leading-tight">
              {plainInfo.title}
            </h2>

            <p className="text-sm text-text-secondary leading-relaxed max-w-2xl">
              {plainInfo.meaning}
            </p>

            {/* What you should do right now */}
            <div className="p-3.5 rounded-xl bg-surface/80 border border-border-glass backdrop-blur-md space-y-1.5">
              <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                <Lightbulb size={14} className="text-primary" /> What should you do right now?
              </span>
              <ul className="space-y-1 text-xs text-text-secondary list-none pl-0">
                {scan.recommendations.slice(0, 2).map((rec, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-primary font-bold font-mono shrink-0">→</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Visual Threat Score Gauge */}
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 shrink-0 w-full lg:w-auto justify-center px-5 py-4 rounded-2xl bg-surface/85 border border-border-glass backdrop-blur-md shadow-glass-sm">
            <ThreatScoreGauge score={scan.riskScore} size={125} strokeWidth={9} />

            <div className="flex flex-col gap-1 text-center sm:text-left sm:border-l border-border-glass sm:pl-4 min-w-[130px]">
              <span className="text-[11px] uppercase font-mono tracking-widest text-text-muted">Safety Score</span>
              <span className={`text-base font-bold capitalize ${isHighRisk ? 'text-risk-high' : isMediumRisk ? 'text-risk-medium' : 'text-risk-low'
                }`}>
                {scan.riskLevel} Risk
              </span>
              <span className="text-xs text-text-muted leading-tight">
                {isHighRisk
                  ? 'High risk of fraud or malware'
                  : isMediumRisk
                    ? 'Caution recommended'
                    : 'Passed standard safety checks'}
              </span>
            </div>
          </div>
        </div>

        {/* Warning Callout Bar */}
        {isHighRisk && (
          <div className="mt-4 pt-4 border-t border-risk-high/30 flex items-center gap-2 text-xs font-bold text-risk-high">
            <AlertTriangle size={15} className="shrink-0 animate-pulse" />
            <span>DO NOT OPEN: This item has been quarantined. Never enter passwords, OTP codes, or banking details.</span>
          </div>
        )}
      </div>

      {/* ============================================================
          VIEW MODE TOGGLE: "EASY TO UNDERSTAND" VS "TECHNICAL FORENSICS"
          ============================================================ */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-raised border border-border-glass">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-text-muted font-mono font-bold uppercase mr-1 w-full sm:w-auto">View Mode:</span>
          <button
            onClick={() => { setHasManualViewOverride(true); setViewMode('simple'); }}
            className={`flex-1 sm:flex-initial justify-center px-3 py-2 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 ${viewMode === 'simple'
              ? 'bg-primary text-background shadow-glow'
              : 'text-text-muted hover:text-text-primary bg-surface border border-border-glass sm:border-transparent sm:bg-transparent'
              }`}
          >
            <UserCheck size={14} className="shrink-0" />
            <span>Simple Guide (For Everyone)</span>
          </button>
          <button
            onClick={() => { setHasManualViewOverride(true); setViewMode('technical'); }}
            className={`flex-1 sm:flex-initial justify-center px-3 py-2 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 ${viewMode === 'technical'
              ? 'bg-primary text-background shadow-glow'
              : 'text-text-muted hover:text-text-primary bg-surface border border-border-glass sm:border-transparent sm:bg-transparent'
              }`}
          >
            <Terminal size={14} className="shrink-0" />
            <span>Technical Details (For IT)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isGuest && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSaveToHistory}
                disabled={saved}
                leftIcon={<Bookmark size={13} />}
                className="text-xs font-mono"
              >
                {saved ? 'Saved in History' : 'Save to History'}
              </Button>
              {scan.riskLevel !== 'low' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFpOpen(true)}
                  disabled={fpSubmitted}
                  leftIcon={<Flag size={13} />}
                  className="text-xs font-mono text-text-secondary"
                >
                  {fpSubmitted ? 'Appeal Pending' : 'Report False Positive'}
                </Button>
              )}
            </>
          )}
          {onReset && (
            <Button variant="ghost" size="sm" onClick={onReset} leftIcon={<RefreshCw size={13} />} className="text-xs font-mono">
              Scan Another
            </Button>
          )}
        </div>
      </div>

      {/* Target Asset String Bar */}
      <div className="p-3.5 rounded-xl bg-surface border border-border-glass flex items-center justify-between gap-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <span className="text-[11px] font-mono uppercase text-text-muted shrink-0">Evaluated Item:</span>
          <span className="font-mono text-xs text-primary truncate bg-surface-raised px-2.5 py-1 rounded border border-border-glass block max-w-full">
            {scan.target}
          </span>
        </div>
        <button
          onClick={handleCopyTarget}
          className="p-1.5 rounded-lg bg-surface-raised hover:bg-surface border border-border-glass text-text-muted hover:text-primary transition-all shrink-0"
          title="Copy target"
        >
          {copied ? <Check size={14} className="text-risk-low" /> : <Copy size={14} />}
        </button>
      </div>

      {/* ============================================================
          MODE 1: SIMPLE GUIDE (FOR NON-TECH USERS)
          ============================================================ */}
      {viewMode === 'simple' && (
        <div className="space-y-5 animate-fade-in">
          {/* Warning Signs Explained Simply */}
          <div className="cyber-card p-6">
            <h3 className="text-sm font-bold text-text-primary mb-1 flex items-center gap-2">
              <Lightbulb size={16} className="text-primary" />
              Why was this flagged? (In Plain English)
            </h3>
            <p className="text-xs text-text-muted mb-4">
              Here are the exact red flags our system detected without any confusing technical jargon
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {scan.indicators.map((ind, idx) => (
                <div
                  key={ind.id || idx}
                  className="p-4 rounded-xl bg-surface border border-border-glass space-y-2 hover:border-primary/30 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-text-primary">{ind.title}</span>
                    <span
                      className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${ind.severity === 'high'
                        ? 'bg-risk-high/15 text-risk-high'
                        : ind.severity === 'medium'
                          ? 'bg-risk-medium/15 text-risk-medium'
                          : 'bg-risk-low/15 text-risk-low'
                        }`}
                    >
                      {ind.severity === 'high' ? 'High Risk' : ind.severity === 'medium' ? 'Warning' : 'Low Risk'}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed">{ind.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Actionable Steps To Take */}
          <div className="cyber-card p-6">
            <h3 className="text-sm font-bold text-text-primary mb-1 flex items-center gap-2">
              <ShieldCheck size={16} className="text-risk-low" />
              Recommended Safety Steps
            </h3>
            <p className="text-xs text-text-muted mb-4">
              Follow these simple precautions to ensure your accounts and device remain completely safe
            </p>

            <div className="space-y-3">
              {scan.recommendations.map((rec, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-surface border border-border-glass flex items-start gap-3">
                  <div className="size-6 rounded-lg bg-primary/10 border border-primary/20 text-primary font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed pt-0.5">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODE 2: TECHNICAL DETAILS (FOR IT PROFESSIONALS & ANALYSTS)
          ============================================================ */}
      {viewMode === 'technical' && (
        <div className="space-y-5 animate-fade-in">
          {/* Technical Sub-Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-border-glass pb-2 text-xs font-mono">
            <button
              onClick={() => setTechTab('indicators')}
              className={`px-3 py-1.5 rounded-lg transition-all ${techTab === 'indicators' ? 'bg-primary/15 text-primary border border-primary/30 font-bold' : 'text-text-muted hover:text-text-primary'
                }`}
            >
              Heuristic Signals ({scan.indicators.length})
            </button>
            <button
              onClick={() => setTechTab('telemetry')}
              className={`px-3 py-1.5 rounded-lg transition-all ${techTab === 'telemetry' ? 'bg-primary/15 text-primary border border-primary/30 font-bold' : 'text-text-muted hover:text-text-primary'
                }`}
            >
              Evidence Notes ({scan.evidence.length})
            </button>
            {scan.technicalDetails && (
              <button
                onClick={() => setTechTab('network')}
                className={`px-3 py-1.5 rounded-lg transition-all ${techTab === 'network' ? 'bg-primary/15 text-primary border border-primary/30 font-bold' : 'text-text-muted hover:text-text-primary'
                  }`}
              >
                Network & TLS Telemetry
              </button>
            )}
          </div>

          {techTab === 'indicators' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {scan.indicators.map((ind) => (
                <div key={ind.id} className="p-4 rounded-xl bg-surface border border-border-glass space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-text-primary">{ind.title}</span>
                    <span className="text-[10px] uppercase text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                      {ind.severity}
                    </span>
                  </div>
                  <p className="text-text-secondary text-[11px] leading-relaxed">{ind.description}</p>
                  {ind.evidenceSnippet && (
                    <div className="p-2 rounded bg-background border border-border-glass text-primary text-[10px] break-all">
                      &gt; {ind.evidenceSnippet}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {techTab === 'telemetry' && (
            <div className="cyber-card p-5 space-y-2 font-mono text-xs">
              {scan.evidence.map((ev, i) => (
                <div key={i} className="p-2 rounded bg-surface border border-border-glass flex items-center gap-2 text-text-secondary">
                  <span className="text-secondary select-none">&bull;</span>
                  <span>{ev}</span>
                </div>
              ))}
            </div>
          )}

          {techTab === 'network' && scan.technicalDetails && (
            <div className="cyber-card p-5 font-mono text-xs space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {scan.technicalDetails.ipAddress && (
                  <div className="p-3 bg-surface rounded-lg border border-border-glass">
                    <span className="text-[10px] text-text-muted uppercase block">Remote Host IP</span>
                    <span className="text-text-primary font-bold">{scan.technicalDetails.ipAddress}</span>
                  </div>
                )}
                {scan.technicalDetails.asn && (
                  <div className="p-3 bg-surface rounded-lg border border-border-glass">
                    <span className="text-[10px] text-text-muted uppercase block">BGP ASN & Provider</span>
                    <span className="text-text-primary font-bold">{scan.technicalDetails.asn}</span>
                  </div>
                )}
                {scan.technicalDetails.geoCountry && (
                  <div className="p-3 bg-surface rounded-lg border border-border-glass">
                    <span className="text-[10px] text-text-muted uppercase block">Geolocation</span>
                    <span className="text-text-primary font-bold">{scan.technicalDetails.geoCountry}</span>
                  </div>
                )}
                {scan.technicalDetails.domainAge && (
                  <div className="p-3 bg-surface rounded-lg border border-border-glass">
                    <span className="text-[10px] text-text-muted uppercase block">Domain Age</span>
                    <span className="text-text-primary font-bold">{scan.technicalDetails.domainAge}</span>
                  </div>
                )}
                {scan.technicalDetails.sslIssuer && (
                  <div className="p-3 bg-surface rounded-lg border border-border-glass">
                    <span className="text-[10px] text-text-muted uppercase block">SSL Issuer</span>
                    <span className="text-text-primary font-bold">{scan.technicalDetails.sslIssuer}</span>
                  </div>
                )}
                {scan.technicalDetails.fileEntropy !== undefined && (
                  <div className="p-3 bg-surface rounded-lg border border-border-glass">
                    <span className="text-[10px] text-text-muted uppercase block">Shannon Entropy</span>
                    <span className="text-text-primary font-bold">{scan.technicalDetails.fileEntropy} / 8.00</span>
                  </div>
                )}
                {scan.technicalDetails.qrCodeUrl && (
                  <div className="p-3 bg-surface rounded-lg border border-border-glass sm:col-span-2">
                    <span className="text-[10px] text-text-muted uppercase block">Decoded QR Payload</span>
                    <span className="text-primary font-bold break-all">{scan.technicalDetails.qrCodeUrl}</span>
                  </div>
                )}
                {scan.technicalDetails.detectedVisualText && (
                  <div className="p-3 bg-surface rounded-lg border border-border-glass">
                    <span className="text-[10px] text-text-muted uppercase block">Optical OCR / Matrix Text</span>
                    <span className="text-text-primary font-bold break-all">{scan.technicalDetails.detectedVisualText}</span>
                  </div>
                )}
              </div>

              {scan.technicalDetails.dnsRecords && scan.technicalDetails.dnsRecords.length > 0 && (
                <div className="p-3 bg-surface rounded-lg border border-border-glass space-y-1">
                  <span className="text-[10px] text-text-muted uppercase block mb-1">DNS Resolution</span>
                  {scan.technicalDetails.dnsRecords.map((r, i) => (
                    <div key={i} className="text-text-secondary text-[11px]">{r}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Guest Sign Up CTA */}
      {isGuest && (
        <div className="cyber-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4 border-border-cyber">
          <div>
            <h4 className="text-sm font-bold text-text-primary">Want to save your scan reports and test files or emails?</h4>
            <p className="text-xs text-text-secondary mt-0.5">
              Create a free demonstration account to keep your history and inspect messages, QR codes, and files.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/auth/register">
              <Button size="sm" className="btn-glow font-mono text-xs">Create Free Account</Button>
            </Link>
            <Link href="/auth/login">
              <Button variant="outline" size="sm" className="font-mono text-xs">Sign In</Button>
            </Link>
          </div>
        </div>
      )}

      <Dialog
        open={fpOpen}
        onClose={() => setFpOpen(false)}
        title="Report False Positive"
        description="Submit a justification to the SOC Analyst team if you believe this item is safe."
      >
        <form onSubmit={handleSubmitFalsePositive} className="space-y-4">
          <Textarea
            label="Business Justification"
            placeholder="Explain why this domain, email, or file is legitimate (e.g., official vendor invoice portal)..."
            value={fpReason}
            onChange={(e) => setFpReason(e.target.value)}
            rows={4}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setFpOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={fpSubmitting} leftIcon={<Flag size={14} />}>
              Submit Appeal
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
