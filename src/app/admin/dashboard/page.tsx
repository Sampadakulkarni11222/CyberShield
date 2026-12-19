'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users, Shield, Server, Activity, Bug, Zap,
  Lock, HardDrive, ArrowRight, CheckCircle, AlertTriangle,
  Cpu, Terminal, ShieldAlert, Database, Wifi
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { useAppState } from '@/lib/store';
import { formatRelativeTime } from '@/lib/utils';
import { AttackSurfaceMonitor } from '@/components/ui/CyberGraphics';

export default function AdminDashboardPage() {
  const { users, scans, integrations, auditLogs, detectionRules } = useAppState();
  const router = useRouter();

  const totalUsers = users.length;
  const activeAnalysts = users.filter((u) => u.role === 'analyst').length;
  const flaggedItems = scans.filter((s) => s.riskLevel === 'high').length;
  const connectedIntegrations = integrations.filter((i) => i.status === 'connected').length;

  return (
    <AppShell>
      <PageHeader
        title="Platform Administration & Governance Console"
        subtitle="Global platform status, user role management, heuristic detection rules, model governance, and audit trails."
        actions={
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-risk-low/10 border border-risk-low/30 text-risk-low text-xs font-mono font-bold">
              <span className="size-2 rounded-full bg-risk-low animate-pulse" />
              SYSTEM: HEALTHY 99.98%
            </span>
            <Link href="/admin/system-health">
              <Button size="sm" leftIcon={<Activity size={14} />} className="btn-glow">
                Health Diagnostics
              </Button>
            </Link>
          </div>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Administrator Console: All operational telemetry, user privileges, detection rules, and integrations are managed in local demonstration mode." />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="cyber-card p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Users size={18} />
            </div>
            <span className="text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
              {activeAnalysts} Analysts
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">Registered Users</span>
          <div className="text-3xl font-black font-mono text-text-primary mt-1 text-glow-teal">{totalUsers}</div>
          <p className="text-[11px] text-text-secondary mt-1">+3 pending approval</p>
        </div>

        <div className="cyber-card p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary">
              <Shield size={18} />
            </div>
            <span className="text-[10px] font-mono text-secondary bg-secondary/10 px-2 py-0.5 rounded border border-secondary/20">
              Telemetry Log
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">Total Scans Ingested</span>
          <div className="text-3xl font-black font-mono text-text-primary mt-1 text-glow-blue">{scans.length}</div>
          <p className="text-[11px] text-text-secondary mt-1">{flaggedItems} threats neutralized</p>
        </div>

        <div className="cyber-card p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-risk-medium/10 border border-risk-medium/20 flex items-center justify-center text-risk-medium">
              <Bug size={18} />
            </div>
            <span className="text-[10px] font-mono text-risk-medium bg-risk-medium/15 px-2 py-0.5 rounded border border-risk-medium/30">
              Heuristic Sets
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">Active Detection Rules</span>
          <div className="text-3xl font-black font-mono text-text-primary mt-1">
            {detectionRules.filter((r) => r.status === 'enabled').length}
          </div>
          <p className="text-[11px] text-text-secondary mt-1">497 matches past 24h</p>
        </div>

        <div className="cyber-card p-5 border-risk-low/30">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-risk-low/10 border border-risk-low/30 flex items-center justify-center text-risk-low">
              <Server size={18} />
            </div>
            <span className="text-[10px] font-mono text-risk-low bg-risk-low/15 px-2 py-0.5 rounded border border-risk-low/30">
              Core Grid
            </span>
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-risk-low">Integrations Online</span>
          <div className="text-3xl font-black font-mono text-risk-low mt-1">
            {connectedIntegrations}/{integrations.length}
          </div>
          <p className="text-[11px] text-text-secondary mt-1">All core cluster nodes healthy</p>
        </div>
      </div>

      {/* Live Cluster Attack Surface */}
      <div className="mb-6">
        <AttackSurfaceMonitor />
      </div>

      {/* Main Grid: Integrations Status + Recent Audit Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Integrations Health Card (2 cols) */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-text-primary">Core Service Connectors</h3>
                  <p className="text-xs text-text-muted mt-0.5">Real-time status of backend multi-engine clusters and inference services</p>
                </div>
                <Link href="/admin/integrations">
                  <Button variant="ghost" size="sm" rightIcon={<ArrowRight size={14} />} className="text-xs font-mono">
                    Manage ({integrations.length})
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardBody className="p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {integrations.map((integ) => (
                  <div key={integ.id} className="p-3.5 rounded-xl bg-surface-raised border border-border-glass hover:border-primary/40 transition-colors space-y-2 shadow-glass-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-text-primary truncate">{integ.name}</span>
                      <StatusBadge status={integ.status} />
                    </div>
                    <p className="text-[11px] text-text-muted line-clamp-1 font-mono">{integ.service}</p>
                    <div className="flex justify-between items-center text-[10px] font-mono text-text-muted pt-2 border-t border-border-glass/50">
                      <span className="text-primary font-bold">Latency: {integ.latencyMs ? `${integ.latencyMs}ms` : '—'}</span>
                      <span className="truncate max-w-[120px] text-text-secondary">{integ.endpointMasked}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Recent Audit Logs (1 col) */}
        <div>
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-text-primary">Administrative Audit Stream</h3>
                  <p className="text-xs text-text-muted mt-0.5">Immutable governance actions</p>
                </div>
                <Link href="/admin/audit-logs">
                  <Button variant="ghost" size="sm" className="h-6 text-[11px] px-2 font-mono">
                    View Logs
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardBody className="p-4 space-y-3">
              {auditLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-surface-raised border border-border-glass space-y-1 shadow-glass-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-primary">{log.actor}</span>
                    <span className="text-[10px] font-mono text-text-muted">{formatRelativeTime(log.timestamp)}</span>
                  </div>
                  <p className="text-xs font-semibold text-text-primary truncate">{log.action}</p>
                  <p className="text-[11px] text-text-muted font-mono truncate">{log.target}</p>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Quick Admin Actions Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Link href="/admin/users" className="cyber-card p-5 group block">
          <div className="icon-glow-teal w-10 h-10 mb-3">
            <Users size={18} />
          </div>
          <h4 className="text-xs font-bold text-text-primary group-hover:text-primary transition-colors">Manage Users & Roles</h4>
          <p className="text-[11px] text-text-muted mt-1 leading-relaxed">Suspend, grant analyst access, reset credentials</p>
        </Link>
        <Link href="/admin/detection-rules" className="cyber-card p-5 group block">
          <div className="icon-glow-teal w-10 h-10 mb-3">
            <Bug size={18} />
          </div>
          <h4 className="text-xs font-bold text-text-primary group-hover:text-primary transition-colors">Detection Rules</h4>
          <p className="text-[11px] text-text-muted mt-1 leading-relaxed">Configure heuristics, entropy & quishing limits</p>
        </Link>
        <Link href="/admin/models" className="cyber-card p-5 group block">
          <div className="icon-glow-blue w-10 h-10 mb-3">
            <Zap size={18} />
          </div>
          <h4 className="text-xs font-bold text-text-primary group-hover:text-primary transition-colors">AI Models & Evaluation</h4>
          <p className="text-[11px] text-text-muted mt-1 leading-relaxed">Review PhishGuard NLP & typosquat metrics</p>
        </Link>
        <Link href="/admin/backup-recovery" className="cyber-card p-5 group block">
          <div className="icon-glow-teal w-10 h-10 mb-3">
            <HardDrive size={18} />
          </div>
          <h4 className="text-xs font-bold text-text-primary group-hover:text-primary transition-colors">Backup & Snapshots</h4>
          <p className="text-[11px] text-text-muted mt-1 leading-relaxed">Disaster recovery and telemetry archives</p>
        </Link>
      </div>
    </AppShell>
  );
}
