'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Globe, Mail, MessageSquare, FileText, Image, Video,
  ShieldAlert, ShieldCheck, ArrowRight, ExternalLink,
  AlertTriangle, History, CheckCircle2, Shield, Activity,
  Cpu, Lock, Search, Terminal, Zap, Radar, Lightbulb,
  Check, UserCheck, HelpCircle
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { RiskBadge } from '@/components/ui/Badge';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { useAppState } from '@/lib/store';
import { formatRelativeTime, getScanCategoryLabel } from '@/lib/utils';
import { CyberRadarHUD, AttackSurfaceMonitor } from '@/components/ui/CyberGraphics';

export default function UserDashboard() {
  const { scans } = useAppState();
  const router = useRouter();
  const [filterRisk, setFilterRisk] = useState<string>('all');

  const totalScans = scans.length;
  const highRiskScans = scans.filter((s) => s.riskLevel === 'high');
  const mediumRiskScans = scans.filter((s) => s.riskLevel === 'medium');
  const lowRiskScans = scans.filter((s) => s.riskLevel === 'low');
  const inconclusiveScans = scans.filter((s) => s.riskLevel === 'inconclusive');

  const urlScans = scans.filter((s) => s.category === 'url').length;
  const fileScans = scans.filter((s) => s.category === 'file').length;
  const emailScans = scans.filter((s) => s.category === 'email').length;
  const threatsFlagged = highRiskScans.length;

  const quickActions = [
    {
      label: 'Check a Web Link',
      icon: Globe,
      href: '/scanner/url',
      desc: 'Verify shopping, bank, and package tracking links before clicking.',
      badge: 'Most Popular',
      color: 'teal'
    },
    {
      label: 'Check an Email',
      icon: Mail,
      href: '/scanner/email',
      desc: 'Spot fake senders, fake invoices, and gift card fraud in email messages.',
      badge: 'Protected',
      color: 'blue'
    },
    {
      label: 'Check a File',
      icon: FileText,
      href: '/scanner/file',
      desc: 'Safely test downloads, PDFs, and executables without running them.',
      badge: 'Air-Gapped',
      color: 'teal'
    },
    {
      label: 'Check WhatsApp',
      icon: MessageSquare,
      href: '/scanner/whatsapp',
      desc: 'Verify forwarded reward links, job offers, and verification codes.',
      badge: 'Anti-Scam',
      color: 'blue'
    },
    {
      label: 'Scan QR Code / Image',
      icon: Image,
      href: '/scanner/image',
      desc: 'Decode parking or restaurant QR codes before opening them on phone.',
      badge: 'Vision OCR',
      color: 'teal'
    },
    {
      label: 'Check a Video',
      icon: Video,
      href: '/scanner/video',
      desc: 'Spot AI deepfakes and fake crypto celebrity endorsements.',
      badge: 'Deepfake AI',
      color: 'blue'
    },
  ];

  const filteredScans = filterRisk === 'all'
    ? scans.slice(0, 6)
    : scans.filter(s => s.riskLevel === filterRisk).slice(0, 6);

  return (
    <AppShell>
      {/* Friendly Page Header */}
      <PageHeader
        title="Your Security Dashboard"
        subtitle="Inspect suspicious links, files, and messages safely before opening them on your computer or phone."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/profile">
              <Button variant="outline" size="sm" leftIcon={<UserCheck size={14} />} className="font-mono text-xs">
                Your Safety Level
              </Button>
            </Link>
            <Link href="/scanner/url">
              <Button size="sm" leftIcon={<Globe size={14} />} className="btn-glow font-mono text-xs">
                Check a Link Now
              </Button>
            </Link>
          </div>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Beginner-Friendly Protection: CyberShield tests everything in a secure sandbox. Submitted links and files are never opened on your personal computer." />
      </div>

      {/* ============================================================
          HOW IT WORKS (Beginner friendly visual guide)
          ============================================================ */}
      <div className="cyber-card p-5 mb-6 border-border-cyber">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb size={16} className="text-primary" />
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-text-primary">
            Quick 3-Step Guide for Everyday Protection
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-surface border border-border-glass flex items-start gap-3">
            <div className="size-6 rounded-lg bg-primary/10 border border-primary/20 text-primary font-mono text-xs font-bold flex items-center justify-center shrink-0">
              1
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">Received something strange?</p>
              <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                Copy the link, paste the email text, or upload the file.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border-glass flex items-start gap-3">
            <div className="size-6 rounded-lg bg-primary/10 border border-primary/20 text-primary font-mono text-xs font-bold flex items-center justify-center shrink-0">
              2
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">We check it in isolation</p>
              <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                Our engines check for phishing tricks, fake brands, and hidden malware.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border-glass flex items-start gap-3">
            <div className="size-6 rounded-lg bg-risk-low/10 border border-risk-low/20 text-risk-low font-mono text-xs font-bold flex items-center justify-center shrink-0">
              3
            </div>
            <div>
              <p className="text-xs font-bold text-text-primary">Get a clear answer</p>
              <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                We tell you in plain English if it's safe and what action to take next.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          METRICS & RADAR HERO ROW
          ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Metric Cards (2 cols) */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="cyber-card p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Globe size={18} />
              </div>
              <span className="text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                Safe Check
              </span>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-text-muted">Web Links Tested</span>
            <div className="text-3xl font-black font-mono text-text-primary mt-1 text-glow-cyan">{urlScans}</div>
            <p className="text-[11px] text-text-secondary mt-1">Checked safely without loading in browser</p>
          </div>

          <div className="cyber-card p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary">
                <FileText size={18} />
              </div>
              <span className="text-[10px] font-mono text-secondary bg-secondary/10 px-2 py-0.5 rounded border border-secondary/20">
                Air-Gapped
              </span>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-text-muted">Files Examined</span>
            <div className="text-3xl font-black font-mono text-text-primary mt-1 text-glow-violet">{fileScans}</div>
            <p className="text-[11px] text-text-secondary mt-1">Tested for hidden malware & scripts</p>
          </div>

          <div className="cyber-card p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-risk-medium/10 border border-risk-medium/20 flex items-center justify-center text-risk-medium">
                <Mail size={18} />
              </div>
              <span className="text-[10px] font-mono text-risk-medium bg-risk-medium/10 px-2 py-0.5 rounded border border-risk-medium/20">
                Phishing Defense
              </span>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-text-muted">Emails Checked</span>
            <div className="text-3xl font-black font-mono text-text-primary mt-1">{emailScans}</div>
            <p className="text-[11px] text-text-secondary mt-1">Inspected for fake sender impersonation</p>
          </div>

          <div className="cyber-card p-5 relative overflow-hidden border-risk-high/40">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-risk-high/15 border border-risk-high/30 flex items-center justify-center text-risk-high">
                <ShieldAlert size={18} />
              </div>
              <span className="text-[10px] font-mono text-risk-high bg-risk-high/15 px-2 py-0.5 rounded border border-risk-high/30 font-bold">
                Threats Caught
              </span>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-risk-high">Dangerous Scams Stopped</span>
            <div className="text-3xl font-black font-mono text-risk-high mt-1 text-glow-crimson">{threatsFlagged}</div>
            <p className="text-[11px] text-text-secondary mt-1">Prevented credential theft & scams</p>
          </div>
        </div>

        {/* Live Cyber Radar HUD */}
        <div className="cyber-card p-5 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="w-full flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="size-2 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-mono font-bold uppercase text-text-primary">Active Threat Radar</span>
            </div>
            <span className="text-[10px] font-mono text-text-muted">360° LIVE</span>
          </div>

          <CyberRadarHUD size={220} activeCount={totalScans} threatCount={threatsFlagged} />

          <p className="text-[11px] text-text-muted mt-2 font-mono">
            Live defensive sweep protecting your sessions
          </p>
        </div>
      </div>

      {/* Telemetry Status Monitor */}
      <div className="mb-6">
        <AttackSurfaceMonitor />
      </div>

      {/* Critical Warnings Notice (If any) */}
      {highRiskScans.length > 0 && (
        <div className="mb-6 rounded-2xl border border-risk-high/40 bg-risk-high/10 p-5 shadow-glow-crimson">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert size={20} className="text-risk-high animate-pulse" />
              <div>
                <h3 className="text-sm font-bold text-text-primary">Dangerous Links Flagged in Your History</h3>
                <p className="text-xs text-text-muted">These items were identified as unsafe to open</p>
              </div>
            </div>
            <span className="text-xs text-risk-high font-mono font-bold bg-risk-high/20 px-2.5 py-1 rounded-lg border border-risk-high/40">
              {highRiskScans.length} Dangerous Items
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {highRiskScans.slice(0, 3).map((threat) => (
              <div
                key={threat.id}
                onClick={() => router.push(`/scanner/${threat.category}?id=${threat.id}`)}
                className="p-3.5 bg-surface rounded-xl border border-risk-high/20 hover:border-risk-high/60 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono text-primary font-bold">{threat.scanNumber}</span>
                  <RiskBadge risk={threat.riskLevel} size="sm" />
                </div>
                <p className="text-xs font-bold text-text-primary truncate group-hover:text-primary transition-colors">
                  {threat.targetDisplay}
                </p>
                <p className="text-[11px] text-text-secondary mt-1 line-clamp-2 leading-relaxed">
                  {threat.verdictTitle}
                </p>
                <div className="mt-2.5 pt-2 border-t border-border-glass flex items-center justify-between text-[10px]">
                  <span className="text-risk-high font-bold font-mono">Threat Score: {threat.riskScore}/100</span>
                  <span className="text-text-muted flex items-center gap-1 group-hover:text-primary transition-colors">
                    Review <ArrowRight size={11} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================
          INSPECTION LAUNCHPAD & RISK BREAKDOWN
          ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Launchpad (2 cols) */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-text-primary">What would you like to inspect?</h3>
                  <p className="text-xs text-text-muted mt-0.5">Select a category to safely test suspicious digital content</p>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {quickActions.map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <Link
                      key={qa.label}
                      href={qa.href}
                      className="p-4 rounded-xl bg-surface-raised border border-border-glass hover:border-primary/40 hover:bg-surface-raised/80 transition-all flex flex-col justify-between group shadow-glass-sm"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="p-2.5 rounded-lg bg-surface border border-border-glass group-hover:border-primary/30 text-primary">
                          <Icon size={18} />
                        </div>
                        <span className="text-[9px] font-mono text-text-muted uppercase px-1.5 py-0.5 rounded bg-surface border border-border-subtle">
                          {qa.badge}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-text-primary group-hover:text-primary transition-colors flex items-center justify-between">
                          <span>{qa.label}</span>
                          <ArrowRight size={13} className="text-text-muted group-hover:text-primary group-hover:translate-x-1 transition-transform" />
                        </p>
                        <p className="text-[11px] text-text-muted mt-1 leading-relaxed">{qa.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Understandable Safety Posture Breakdown (1 col) */}
        <Card className="h-full">
          <CardHeader>
            <h3 className="text-sm font-bold text-text-primary">Inspection Verdicts Summary</h3>
            <p className="text-xs text-text-muted mt-0.5">Understandable breakdown of all items tested</p>
          </CardHeader>
          <CardBody>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="flex items-center gap-1.5 text-risk-high font-semibold">
                    <span className="size-2 rounded-full bg-risk-high animate-pulse" /> 🔴 Dangerous / Do Not Open
                  </span>
                  <span className="font-mono text-text-primary font-bold">
                    {highRiskScans.length}
                  </span>
                </div>
                <div className="w-full bg-surface-raised h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-risk-high h-full rounded-full transition-all duration-500"
                    style={{ width: `${totalScans > 0 ? (highRiskScans.length / totalScans) * 100 : 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="flex items-center gap-1.5 text-risk-medium font-semibold">
                    <span className="size-2 rounded-full bg-risk-medium" /> 🟡 Caution / Be Careful
                  </span>
                  <span className="font-mono text-text-primary font-bold">
                    {mediumRiskScans.length}
                  </span>
                </div>
                <div className="w-full bg-surface-raised h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-risk-medium h-full rounded-full transition-all duration-500"
                    style={{ width: `${totalScans > 0 ? (mediumRiskScans.length / totalScans) * 100 : 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="flex items-center gap-1.5 text-risk-low font-semibold">
                    <span className="size-2 rounded-full bg-risk-low" /> 🟢 Safe / Verified Official
                  </span>
                  <span className="font-mono text-text-primary font-bold">
                    {lowRiskScans.length}
                  </span>
                </div>
                <div className="w-full bg-surface-raised h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-risk-low h-full rounded-full transition-all duration-500"
                    style={{ width: `${totalScans > 0 ? (lowRiskScans.length / totalScans) * 100 : 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="flex items-center gap-1.5 text-text-muted font-semibold">
                    <span className="size-2 rounded-full bg-text-muted" /> ⚪ Unconfirmed / Re-test
                  </span>
                  <span className="font-mono text-text-primary font-bold">
                    {inconclusiveScans.length}
                  </span>
                </div>
                <div className="w-full bg-surface-raised h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-text-muted h-full rounded-full transition-all duration-500"
                    style={{ width: `${totalScans > 0 ? (inconclusiveScans.length / totalScans) * 100 : 0}%` }}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-border-glass text-[11px] text-text-muted leading-relaxed">
                <HelpCircle size={13} className="inline mr-1 text-primary" />
                Never assume an unconfirmed link is safe. When in doubt, avoid clicking and check with the sender directly.
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ============================================================
          RECENT INSPECTIONS TABLE WITH FRIENDLY LABELS
          ============================================================ */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-text-primary">Your Recent Inspections</h3>
              <p className="text-xs text-text-muted mt-0.5">Click any inspection to view plain-English advice and safety steps</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-surface-raised p-1 rounded-lg border border-border-glass text-[11px] font-mono">
                {['all', 'high', 'medium', 'low'].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setFilterRisk(filter)}
                    className={`px-2 py-0.5 rounded capitalize transition-all ${
                      filterRisk === filter
                        ? 'bg-primary text-background font-bold'
                        : 'text-text-muted hover:text-text-primary'
                    }`}
                  >
                    {filter === 'high' ? 'Dangerous' : filter === 'medium' ? 'Caution' : filter === 'low' ? 'Safe' : 'All'}
                  </button>
                ))}
              </div>

              <Link href="/history">
                <Button variant="ghost" size="sm" rightIcon={<History size={14} />} className="text-xs font-mono">
                  Full History
                </Button>
              </Link>
            </div>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-mono font-medium">Scan ID</th>
                  <th className="py-3 px-4 font-medium">Tested Item</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Safety Result</th>
                  <th className="py-3 px-4 font-medium">Risk Level</th>
                  <th className="py-3 px-4 font-medium">When</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredScans.map((scan) => (
                  <tr key={scan.id} className="hover:bg-surface-raised/50 transition-colors">
                    <td className="py-3 px-4 font-mono text-primary font-bold">{scan.scanNumber}</td>
                    <td className="py-3 px-4 max-w-xs truncate text-text-primary font-medium" title={scan.target}>
                      {scan.targetDisplay}
                    </td>
                    <td className="py-3 px-4 capitalize text-text-secondary font-mono text-[11px]">
                      {getScanCategoryLabel(scan.category)}
                    </td>
                    <td className="py-3 px-4">
                      <RiskBadge risk={scan.riskLevel} size="sm" />
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className={`font-bold ${
                        scan.riskScore > 75 ? 'text-risk-high' : scan.riskScore > 35 ? 'text-risk-medium' : 'text-risk-low'
                      }`}>
                        {scan.riskScore}/100
                      </span>
                    </td>
                    <td className="py-3 px-4 text-text-muted font-mono text-[11px]">
                      {formatRelativeTime(scan.timestamp)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link href={`/scanner/${scan.category}?id=${scan.id}`}>
                        <Button variant="ghost" size="sm" className="h-7 text-[11px] px-2.5">
                          View Advice
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </AppShell>
  );
}
