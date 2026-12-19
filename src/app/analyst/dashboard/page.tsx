'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert, Search, Flag, Briefcase, AlertTriangle,
  ArrowRight, CheckCircle, Clock, ExternalLink, Activity,
  Terminal, ShieldCheck, Database, Zap, Cpu, Lock
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge, RiskBadge } from '@/components/ui/Badge';
import { useAppState } from '@/lib/store';
import { formatRelativeTime } from '@/lib/utils';
import { CyberRadarHUD } from '@/components/ui/CyberGraphics';

export default function AnalystDashboardPage() {
  const { investigations, cases, falsePositives, threatIntel } = useAppState();
  const router = useRouter();

  const highRiskCount = investigations.filter((i) => i.riskLevel === 'high').length;
  const awaitingReviewCount = investigations.filter((i) => i.reviewStatus === 'needs_review').length;
  const activeCasesCount = cases.filter((c) => c.status === 'open' || c.status === 'investigating').length;
  const pendingFalsePositives = falsePositives.filter((fp) => fp.status === 'pending').length;

  return (
    <AppShell>
      <PageHeader
        title="Security Analyst Operations Console (SOC)"
        subtitle="Triage suspicious telemetry, validate threat indicators, manage active investigations, and resolve false positives."
        actions={
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-risk-high/10 border border-risk-high/30 text-risk-high text-xs font-mono font-bold">
              <span className="size-2 rounded-full bg-risk-high animate-ping-slow" />
              THREAT LEVEL: ELEVATED
            </span>
            <Link href="/analyst/investigations">
              <Button size="sm" leftIcon={<Search size={14} />} className="btn-glow">
                Investigation Queue ({awaitingReviewCount})
              </Button>
            </Link>
          </div>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Analyst SOC Console: Real-time telemetry, automated IOC feeds, and case dossiers are managed in local demonstration state." />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="cyber-card p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Search size={18} />
            </div>
            <span className="text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
              Active Dossiers
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">Total Investigations</span>
          <div className="text-3xl font-black font-mono text-text-primary mt-1 text-glow-teal">{investigations.length}</div>
          <p className="text-[11px] text-text-secondary mt-1">4 added in last 24h</p>
        </div>

        <div className="cyber-card p-5 border-risk-medium/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-risk-medium/10 border border-risk-medium/20 flex items-center justify-center text-risk-medium">
              <Clock size={18} />
            </div>
            <span className="text-[10px] font-mono text-risk-medium bg-risk-medium/15 px-2 py-0.5 rounded border border-risk-medium/30">
              Immediate Triage
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-risk-medium">Awaiting Review</span>
          <div className="text-3xl font-black font-mono text-risk-medium mt-1">{awaitingReviewCount}</div>
          <p className="text-[11px] text-text-secondary mt-1">Requires analyst sign-off</p>
        </div>

        <div className="cyber-card p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary">
              <Briefcase size={18} />
            </div>
            <span className="text-[10px] font-mono text-secondary bg-secondary/10 px-2 py-0.5 rounded border border-secondary/20">
              Incident Response
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">Active SOC Cases</span>
          <div className="text-3xl font-black font-mono text-text-primary mt-1 text-glow-blue">{activeCasesCount}</div>
          <p className="text-[11px] text-text-secondary mt-1">1 Critical severity case</p>
        </div>

        <div className="cyber-card p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-risk-high/10 border border-risk-high/20 flex items-center justify-center text-risk-high">
              <Flag size={18} />
            </div>
            <span className="text-[10px] font-mono text-text-muted bg-surface px-2 py-0.5 rounded border border-border-glass">
              User Submitted
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">False Positive Reports</span>
          <div className="text-3xl font-black font-mono text-text-primary mt-1">{pendingFalsePositives}</div>
          <p className="text-[11px] text-text-secondary mt-1">Heuristic rule tuning pending</p>
        </div>
      </div>

      {/* Main Grid: Priority Investigation Queue + Detection Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Active Investigation Queue (2 cols) */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-text-primary">Priority Investigation Queue</h3>
                  <p className="text-xs text-text-muted mt-0.5">High-impact threats requiring analyst classification and containment</p>
                </div>
                <Link href="/analyst/investigations">
                  <Button variant="ghost" size="sm" rightIcon={<ArrowRight size={14} />} className="text-xs font-mono">
                    View All ({investigations.length})
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardBody className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                    <tr>
                      <th className="py-3 px-4 font-mono font-medium">Inv ID</th>
                      <th className="py-3 px-4 font-medium">Flagged Target</th>
                      <th className="py-3 px-4 font-medium">Risk</th>
                      <th className="py-3 px-4 font-medium">Review Status</th>
                      <th className="py-3 px-4 font-medium">Assigned</th>
                      <th className="py-3 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {investigations.slice(0, 5).map((inv) => (
                      <tr
                        key={inv.id}
                        className="hover:bg-surface-raised/60 transition-colors cursor-pointer group"
                        onClick={() => router.push(`/analyst/investigations/${inv.id}`)}
                      >
                        <td className="py-3 px-4 font-mono text-primary font-bold">{inv.id.toUpperCase()}</td>
                        <td className="py-3 px-4 max-w-xs truncate text-text-primary font-medium group-hover:text-primary transition-colors" title={inv.target}>
                          {inv.target}
                        </td>
                        <td className="py-3 px-4">
                          <RiskBadge risk={inv.riskLevel} size="sm" />
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={inv.reviewStatus} />
                        </td>
                        <td className="py-3 px-4 text-text-secondary truncate max-w-[120px] font-mono text-[11px]">{inv.assignedAnalyst}</td>
                        <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <Link href={`/analyst/investigations/${inv.id}`}>
                            <Button variant="ghost" size="sm" className="h-7 text-[11px] px-2.5">
                              Triage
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
        </div>

        {/* Threat Intel Highlights (1 col) */}
        <div>
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-text-primary">Recent IOC Ingests</h3>
                  <p className="text-xs text-text-muted mt-0.5">Automated threat indicators</p>
                </div>
                <Link href="/analyst/threat-intelligence">
                  <Button variant="ghost" size="sm" className="h-6 text-[11px] px-2 font-mono">
                    Intel Feed
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardBody className="p-4 space-y-3">
              {threatIntel.slice(0, 4).map((ti) => (
                <div key={ti.id} className="p-3 rounded-xl bg-surface-raised border border-border-subtle hover:border-primary/40 transition-colors space-y-1.5 shadow-glass-sm">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-surface border border-border-glass text-secondary font-bold">
                      {ti.type}
                    </span>
                    <RiskBadge risk={ti.risk} size="sm" />
                  </div>
                  <p className="font-mono text-xs text-primary truncate font-bold" title={ti.indicator}>
                    {ti.indicator}
                  </p>
                  <p className="text-[11px] text-text-muted truncate">{ti.associatedCampaign || ti.notes}</p>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Active Cases & False Positives Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-text-primary">Active Security Cases</h3>
                <p className="text-xs text-text-muted mt-0.5">Correlated incidents under SOC investigation</p>
              </div>
              <Link href="/analyst/cases">
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight size={14} />} className="text-xs font-mono">
                  All Cases
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardBody className="space-y-3">
            {cases.slice(0, 3).map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl bg-surface-raised border border-border-glass flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs text-primary font-bold">{c.id.toUpperCase()}</span>
                    <StatusBadge status={c.status} />
                    <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                      c.priority === 'critical' ? 'bg-risk-high/15 text-risk-high' : 'bg-risk-medium/15 text-risk-medium'
                    }`}>
                      {c.priority}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-text-primary truncate">{c.title}</p>
                  <p className="text-[11px] text-text-muted truncate mt-0.5">Assigned to: {c.assignedTo}</p>
                </div>
                <Link href="/analyst/cases" className="shrink-0">
                  <Button variant="ghost" size="sm" className="h-7 text-[11px]">
                    Inspect
                  </Button>
                </Link>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-text-primary">False Positive Review Stream</h3>
                <p className="text-xs text-text-muted mt-0.5">User submissions for heuristic rule re-calibration</p>
              </div>
              <Link href="/analyst/false-positives">
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight size={14} />} className="text-xs font-mono">
                  Review All
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardBody className="space-y-3">
            {falsePositives.slice(0, 3).map((fp) => (
              <div key={fp.id} className="p-3.5 rounded-xl bg-surface-raised border border-border-glass flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs text-text-muted">{fp.scanId}</span>
                    <StatusBadge status={fp.status} />
                  </div>
                  <p className="text-xs font-semibold text-text-primary truncate">{fp.target}</p>
                  <p className="text-[11px] text-text-muted truncate mt-0.5">&quot;{fp.userExplanation}&quot;</p>
                </div>
                <Link href="/analyst/false-positives" className="shrink-0">
                  <Button variant="ghost" size="sm" className="h-7 text-[11px]">
                    Evaluate
                  </Button>
                </Link>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}
