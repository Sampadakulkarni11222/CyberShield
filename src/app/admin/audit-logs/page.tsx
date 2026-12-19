'use client';

import React, { useState, useMemo } from 'react';
import { Lock, Search, Filter, Shield, Calendar, Download } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { useAppState } from '@/lib/store';
import { formatDate } from '@/lib/utils';
import { useToast } from '@/lib/toast';

export default function AuditLogsPage() {
  const { auditLogs } = useAppState();
  const toast = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchSearch =
        log.actor.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.ipAddress.includes(searchTerm);

      const matchRole = roleFilter === 'all' || log.actorRole === roleFilter;
      const matchStatus = statusFilter === 'all' || log.status === statusFilter;

      return matchSearch && matchRole && matchStatus;
    });
  }, [auditLogs, searchTerm, roleFilter, statusFilter]);

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Actor', 'Role', 'Action', 'Target', 'Status', 'IP Address', 'Details'];
    const rows = filtered.map((l) => [
      l.timestamp,
      `"${l.actor}"`,
      l.actorRole,
      l.action,
      `"${l.target.replace(/"/g, '""')}"`,
      l.status,
      l.ipAddress,
      `"${(l.details || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cybershield-audit-logs-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast('success', 'Logs Exported', `Saved ${filtered.length} audit trail records.`);
  };

  return (
    <AppShell>
      <PageHeader
        title="Administrative Security Audit Trail"
        subtitle="Immutable compliance records of user authentication, privilege escalations, rule modifications, and scanner submissions."
        actions={
          <Button variant="outline" size="sm" onClick={handleExportCsv} leftIcon={<Download size={14} />}>
            Export Audit Trail (CSV)
          </Button>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Audit Integrity: Every security configuration change, role modification, and high-impact verdict change is logged with timestamp, actor identity, and originating IP." />
      </div>

      <Card className="mb-6">
        <CardBody className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search actor, action, target, IP..."
                className="w-full rounded-lg bg-surface-raised border border-border-glass text-text-primary text-xs h-9 pl-9 pr-3 focus:outline-none focus:border-primary/50"
              />
            </div>

            <Select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Actor Roles' },
                { value: 'admin', label: 'Administrator' },
                { value: 'analyst', label: 'Security Analyst' },
                { value: 'user', label: 'User' },
              ]}
              className="h-9 text-xs"
            />

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Outcome Statuses' },
                { value: 'success', label: 'Success' },
                { value: 'failure', label: 'Failure' },
                { value: 'warning', label: 'Warning / Throttled' },
              ]}
              className="h-9 text-xs"
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                  <th className="py-3 px-4 font-medium">Actor</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium">Action Performed</th>
                  <th className="py-3 px-4 font-medium">Target Context</th>
                  <th className="py-3 px-4 font-medium">IP Address</th>
                  <th className="py-3 px-4 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-text-muted">{formatDate(log.timestamp)}</td>
                    <td className="py-3 px-4 font-semibold text-text-primary">{log.actor}</td>
                    <td className="py-3 px-4 capitalize font-mono text-secondary">{log.actorRole}</td>
                    <td className="py-3 px-4 font-mono font-medium text-text-primary">{log.action}</td>
                    <td className="py-3 px-4 max-w-xs truncate text-text-secondary" title={log.target}>
                      {log.target}
                    </td>
                    <td className="py-3 px-4 font-mono text-text-muted">{log.ipAddress}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={log.status} />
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

