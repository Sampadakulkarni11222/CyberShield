'use client';

import React, { useState } from 'react';
import { ClipboardList, Download, Filter, FileSpreadsheet, Calendar, ShieldCheck, AlertTriangle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge, RiskBadge } from '@/components/ui/Badge';
import { useAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';

export default function AnalystReportsPage() {
  const { investigations, scans } = useAppState();
  const toast = useToast();

  const [dateRange, setDateRange] = useState('7d');
  const [riskFilter, setRiskFilter] = useState('all');

  const filtered = investigations.filter((i) => {
    return riskFilter === 'all' || i.riskLevel === riskFilter;
  });

  const confirmedThreats = investigations.filter((i) => i.reviewStatus === 'confirmed_threat').length;
  const falsePositives = investigations.filter((i) => i.reviewStatus === 'false_positive').length;
  const inconclusive = investigations.filter((i) => i.reviewStatus === 'inconclusive').length;
  const needsReview = investigations.filter((i) => i.reviewStatus === 'needs_review').length;

  const handleExportCsv = () => {
    const headers = ['Investigation ID', 'Target', 'Type', 'Risk Level', 'Review Status', 'Assigned Analyst', 'First Seen', 'Last Activity'];
    const rows = filtered.map((i) => [
      i.id,
      `"${i.target.replace(/"/g, '""')}"`,
      i.scanType,
      i.riskLevel,
      i.reviewStatus,
      `"${i.assignedAnalyst}"`,
      i.firstSeen,
      i.lastActivity,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cybershield-analyst-report-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast('success', 'Report Downloaded', `Exported ${filtered.length} investigation records to CSV.`);
  };

  return (
    <AppShell>
      <PageHeader
        title="Security Analyst Intelligence Reports"
        subtitle="Aggregate incident metrics, verdict distributions, and generate compliance data exports."
        actions={
          <Button size="sm" onClick={handleExportCsv} leftIcon={<Download size={14} />}>
            Export CSV Dossier
          </Button>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Compliance & Reporting Engine: Generates client-side structured CSV reports directly from the current demonstration telemetry." />
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <p className="text-xs text-text-muted uppercase font-mono">Confirmed Threats</p>
          <p className="text-2xl font-bold text-risk-high mt-1">{confirmedThreats}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">IOCs pushed to firewall</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted uppercase font-mono">Awaiting Triage</p>
          <p className="text-2xl font-bold text-risk-medium mt-1">{needsReview}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">Requires analyst action</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted uppercase font-mono">False Positives</p>
          <p className="text-2xl font-bold text-secondary mt-1">{falsePositives}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">Allowlist adjustments</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted uppercase font-mono">Inconclusive Cloaked</p>
          <p className="text-2xl font-bold text-text-muted mt-1">{inconclusive}</p>
          <p className="text-[11px] text-text-secondary mt-0.5">Defense cloaked targets</p>
        </Card>
      </div>

      {/* Report Filter & Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-text-primary">Triage Summary Export Table</h3>
              <p className="text-xs text-text-muted">Filtered investigation records ready for export</p>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                options={[
                  { value: '24h', label: 'Last 24 Hours' },
                  { value: '7d', label: 'Last 7 Days' },
                  { value: '30d', label: 'Last 30 Days' },
                  { value: 'all', label: 'All Time' },
                ]}
                className="h-8 text-xs w-36"
              />
              <Select
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Risks' },
                  { value: 'high', label: 'High Risk' },
                  { value: 'medium', label: 'Medium Risk' },
                  { value: 'inconclusive', label: 'Inconclusive' },
                ]}
                className="h-8 text-xs w-36"
              />
            </div>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Inv ID</th>
                  <th className="py-3 px-4 font-medium">Target</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Risk</th>
                  <th className="py-3 px-4 font-medium">Review Status</th>
                  <th className="py-3 px-4 font-medium">Assigned Analyst</th>
                  <th className="py-3 px-4 font-medium">First Seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-primary">{inv.id.toUpperCase()}</td>
                    <td className="py-3 px-4 font-medium text-text-primary max-w-xs truncate" title={inv.target}>
                      {inv.target}
                    </td>
                    <td className="py-3 px-4 capitalize text-text-secondary">{inv.scanType}</td>
                    <td className="py-3 px-4">
                      <RiskBadge risk={inv.riskLevel} size="sm" />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={inv.reviewStatus} />
                    </td>
                    <td className="py-3 px-4 text-text-secondary">{inv.assignedAnalyst}</td>
                    <td className="py-3 px-4 text-text-muted">{formatDate(inv.firstSeen)}</td>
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

