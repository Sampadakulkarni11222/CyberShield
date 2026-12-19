'use client';

import React, { useState } from 'react';
import { AlertTriangle, ShieldAlert, Clock, CheckCircle, ArrowRight, Plus } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { useAppState, useRefreshAppState } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import { IncidentInfo } from '@/types';

const INCIDENT_STATUSES: IncidentInfo['status'][] = ['open', 'investigating', 'mitigated', 'resolved'];

export default function IncidentsPage() {
  const { incidents } = useAppState();
  const refreshState = useRefreshAppState();
  const { user } = useAuth();
  const toast = useToast();

  const [selectedIncident, setSelectedIncident] = useState<IncidentInfo | null>(null);
  const [timelineMessage, setTimelineMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const patchIncident = async (id: string, payload: Partial<IncidentInfo>, successTitle: string, successDetail: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/incidents/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast('error', 'Incident Update Failed', data.error || 'Could not update incident.');
        return null;
      }
      setSelectedIncident(data.incident);
      await refreshState();
      toast('success', successTitle, successDetail);
      return data.incident as IncidentInfo;
    } catch {
      toast('error', 'Network Error', 'Failed to persist incident update.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: IncidentInfo['status']) => {
    if (!selectedIncident) return;
    const now = new Date().toISOString();
    const statusEntry = {
      timestamp: now,
      author: user?.name || 'Admin Operator',
      message: `Incident status updated to "${newStatus}".`,
    };
    await patchIncident(
      selectedIncident.id,
      {
        status: newStatus,
        resolvedAt: newStatus === 'resolved' ? now : undefined,
        timeline: [...selectedIncident.timeline, statusEntry],
      },
      'Incident Status Updated',
      `${selectedIncident.id} is now ${newStatus}.`
    );
  };

  const handleAddTimelineEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !timelineMessage.trim()) return;
    const entry = {
      timestamp: new Date().toISOString(),
      author: user?.name || 'Admin Operator',
      message: timelineMessage.trim(),
    };
    const updated = await patchIncident(
      selectedIncident.id,
      { timeline: [...selectedIncident.timeline, entry] },
      'Timeline Entry Added',
      'Appended remediation note to incident log.'
    );
    if (updated) {
      setTimelineMessage('');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="High-Priority Security Incidents"
        subtitle="Critical security events, enterprise-wide coordinated campaigns, and boundary defense status."
      />

      <div className="mb-6">
        <DemoBanner message="Incident Management: Select any incident to update response status and append persistent timeline notes in PostgreSQL." />
      </div>

      <div className="space-y-4">
        {incidents.map((inc) => (
          <Card
            key={inc.id}
            onClick={() => setSelectedIncident(inc)}
            className="p-5 hover:border-risk-high/40 transition-colors cursor-pointer"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-risk-high">{inc.id}</span>
                <StatusBadge status={inc.severity} />
                <StatusBadge status={inc.status} />
              </div>
              <span className="text-xs text-text-muted">Owner: <strong className="text-text-primary">{inc.owner}</strong></span>
            </div>

            <h3 className="text-sm font-bold text-text-primary mb-2">{inc.title}</h3>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-glass text-xs">
              <span className="text-text-muted">Affected Assets:</span>
              {inc.affectedAssets.map((asset) => (
                <span key={asset} className="px-2 py-0.5 rounded bg-surface-raised border border-border-subtle font-mono text-[11px] text-text-secondary">
                  {asset}
                </span>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {selectedIncident && (
        <Dialog
          open={!!selectedIncident}
          onClose={() => setSelectedIncident(null)}
          title={`Incident Dossier: ${selectedIncident.id}`}
          className="max-w-2xl"
        >
          <div className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-1">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <StatusBadge status={selectedIncident.severity} />
                <StatusBadge status={selectedIncident.status} />
              </div>
              <h3 className="text-sm font-bold text-text-primary">{selectedIncident.title}</h3>
              <p className="text-text-muted mt-0.5">
                Incident Lead: {selectedIncident.owner} · Logged {formatDate(selectedIncident.createdAt)}
                {selectedIncident.resolvedAt ? ` · Resolved ${formatRelativeTime(selectedIncident.resolvedAt)}` : ''}
              </p>
            </div>

            {/* Status Update Controls */}
            <div className="p-3 rounded-lg bg-surface-raised border border-border-glass flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-semibold text-text-primary">Incident Status:</span>
              <div className="flex flex-wrap gap-1.5">
                {INCIDENT_STATUSES.map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={selectedIncident.status === st ? 'primary' : 'ghost'}
                    className="h-7 px-2.5 capitalize text-xs"
                    disabled={saving}
                    onClick={() => handleStatusChange(st)}
                  >
                    {st}
                  </Button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface border border-border-glass">
              <span className="font-semibold text-text-primary block mb-1">Impacted Systems:</span>
              <div className="flex flex-wrap gap-1.5">
                {selectedIncident.affectedAssets.map((a) => (
                  <span key={a} className="px-2 py-0.5 rounded bg-surface-raised font-mono text-secondary text-[11px]">
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-text-primary mb-2">Remediation Action Timeline:</h4>
              <div className="space-y-2 pl-2 border-l border-border-glass">
                {selectedIncident.timeline.map((entry, idx) => (
                  <div key={idx} className="relative pl-4 space-y-0.5">
                    <div className="absolute -left-[5px] top-1 size-2 rounded-full bg-primary" />
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-text-primary">{entry.author}</span>
                      <span className="text-text-muted">{formatRelativeTime(entry.timestamp)}</span>
                    </div>
                    <p className="text-text-secondary">{entry.message}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Add Timeline Entry */}
            <form onSubmit={handleAddTimelineEntry} className="space-y-2 pt-3 border-t border-border-glass">
              <Textarea
                label="Append Remediation Update"
                placeholder="Document containment action, firewall push, or recovery status..."
                value={timelineMessage}
                onChange={(e) => setTimelineMessage(e.target.value)}
                rows={2}
                className="text-xs"
              />
              <div className="flex items-center justify-between">
                <Button type="submit" size="sm" loading={saving} disabled={!timelineMessage.trim()} leftIcon={<Plus size={13} />}>
                  Add Timeline Entry
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedIncident(null)}>
                  Close
                </Button>
              </div>
            </form>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}

