'use client';

import React, { useState } from 'react';
import { Download, FileBarChart, Filter, ShieldCheck, AlertTriangle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { useAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';

export default function AdminReportsPage() {
  const { scans, users, incidents, detectionRules } = useAppState();
  const toast = useToast();

  const [reportType, setReportType] = useState('executive_summary');

  const handleDownloadReport = () => {
    const csv = [
      'Metric,Value',
      `Total Scans Completed,${scans.length}`,
      `High Risk Threats Detected,${scans.filter((s) => s.riskLevel === 'high').length}`,
      `Total Registered Users,${users.length}`,
      `Active Heuristic Rules,${detectionRules.filter((r) => r.status === 'enabled').length}`,
      `Critical Open Incidents,${incidents.filter((i) => i.severity === 'critical').length}`,
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `cybershield-admin-${reportType}-${Date.now()}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast('success', 'Report Exported', 'Downloaded administrative executive report in CSV format.');
  };

  return (
    <AppShell>
      <PageHeader
        title="Executive & Administrative Compliance Reports"
        subtitle="Generate enterprise-wide security posture summaries and export SOC performance metrics."
        actions={
          <Button size="sm" onClick={handleDownloadReport} leftIcon={<Download size={14} />}>
            Export Executive Report (CSV)
          </Button>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Reporting Engine: Aggregates real-time threat telemetry and compliance metrics for demonstration audits." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold text-text-primary">Executive Threat Summary</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Consolidated overview of high-risk phishing rates, malware blocked at ingress, and analyst triage velocity.
          </p>
          <div className="pt-3 border-t border-border-glass text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-text-muted">Total Ingress Scans:</span>
              <span className="font-bold font-mono">{scans.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">High-Risk Intercepts:</span>
              <span className="font-bold font-mono text-risk-high">{scans.filter((s) => s.riskLevel === 'high').length}</span>
            </div>
          </div>
          <Button size="sm" variant="outline" className="w-full text-xs" onClick={handleDownloadReport}>
            Download Summary
          </Button>
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold text-text-primary">SOC Incident Audit Dossier</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Forensic incident timelines, analyst assignment distributions, and false-positive resolution rates.
          </p>
          <div className="pt-3 border-t border-border-glass text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-text-muted">Logged Incidents:</span>
              <span className="font-bold font-mono">{incidents.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Active SOC Rules:</span>
              <span className="font-bold font-mono text-primary">{detectionRules.length}</span>
            </div>
          </div>
          <Button size="sm" variant="outline" className="w-full text-xs" onClick={handleDownloadReport}>
            Download Dossier
          </Button>
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold text-text-primary">User Governance & Access Log</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Account provisioning history, role elevation records, 2FA enforcement rates, and administrative actions.
          </p>
          <div className="pt-3 border-t border-border-glass text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-text-muted">Enrolled Users:</span>
              <span className="font-bold font-mono">{users.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Analyst Tiers:</span>
              <span className="font-bold font-mono text-secondary">{users.filter((u) => u.role === 'analyst').length}</span>
            </div>
          </div>
          <Button size="sm" variant="outline" className="w-full text-xs" onClick={handleDownloadReport}>
            Download Access Log
          </Button>
        </Card>
      </div>
    </AppShell>
  );
}

