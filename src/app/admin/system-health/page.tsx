'use client';

import React from 'react';
import { Activity, Server, Zap, ShieldCheck, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { StatCard, Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { useAppState } from '@/lib/store';

export default function SystemHealthPage() {
  const { integrations } = useAppState();

  const connectedCount = integrations.filter((i) => i.status === 'connected').length;
  const healthScore = Math.round((connectedCount / integrations.length) * 100);

  return (
    <AppShell>
      <PageHeader
        title="System Infrastructure Health & Telemetry"
        subtitle="Real-time cluster availability, latency percentiles, scan pipeline throughput, and worker queue depths."
      />

      <div className="mb-6">
        <DemoBanner message="Infrastructure Telemetry: Health indicators and latency times reflect demonstration cluster parameters." />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Cluster Health Score"
          value={`${healthScore}%`}
          icon={<Activity size={20} />}
          color={healthScore > 80 ? 'low' : 'medium'}
          trend="Operational status"
          trendUp={true}
        />
        <StatCard
          label="Avg Pipeline Latency"
          value="68 ms"
          icon={<Zap size={20} />}
          color="primary"
          trend="p95: 142 ms"
          trendUp={true}
        />
        <StatCard
          label="Scanner Availability"
          value="99.98%"
          icon={<ShieldCheck size={20} />}
          color="secondary"
          trend="Past 30 days"
          trendUp={true}
        />
        <StatCard
          label="Worker Queue Depth"
          value="4 tasks"
          icon={<Server size={20} />}
          color="low"
          trend="Normal load"
          trendUp={true}
        />
      </div>

      {/* Subsystem Health Grid */}
      <Card className="mb-6">
        <CardHeader>
          <h3 className="text-sm font-semibold text-text-primary">Subsystem Availability & Service Heartbeats</h3>
          <p className="text-xs text-text-muted">Inspection modules and cloud connectors status</p>
        </CardHeader>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Service Subsystem</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Response Latency</th>
                  <th className="py-3 px-4 font-medium">Uptime (7d)</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {integrations.map((integ) => (
                  <tr key={integ.id} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-text-primary">{integ.name}</td>
                    <td className="py-3 px-4 text-text-muted uppercase text-[11px] font-mono">
                      {integ.category.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {integ.latencyMs ? `${integ.latencyMs} ms` : '—'}
                    </td>
                    <td className="py-3 px-4 text-text-secondary font-mono">
                      {integ.status === 'connected' ? '99.99%' : '94.20%'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={integ.status} />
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

