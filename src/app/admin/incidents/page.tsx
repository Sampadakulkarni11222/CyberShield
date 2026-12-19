'use client';

import React, { useState } from 'react';
import { AlertTriangle, ShieldAlert, Clock, CheckCircle, ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { useAppState } from '@/lib/store';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import { IncidentInfo } from '@/types';

export default function IncidentsPage() {
  const { incidents } = useAppState();
  const [selectedIncident, setSelectedIncident] = useState<IncidentInfo | null>(null);

  return (
    <AppShell>
      <PageHeader
        title="High-Priority Security Incidents"
        subtitle="Critical security events, enterprise-wide coordinated campaigns, and boundary defense status."
      />

      <div className="mb-6">
        <DemoBanner message="Incident Management: Active enterprise incidents with root-cause timelines and affected infrastructure assets." />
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
          <div className="space-y-4 text-xs">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <StatusBadge status={selectedIncident.severity} />
                <StatusBadge status={selectedIncident.status} />
              </div>
              <h3 className="text-sm font-bold text-text-primary">{selectedIncident.title}</h3>
              <p className="text-text-muted mt-0.5">Incident Lead: {selectedIncident.owner} · Logged {formatDate(selectedIncident.createdAt)}</p>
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

            <div className="flex justify-end pt-2 border-t border-border-glass">
              <Button size="sm" onClick={() => setSelectedIncident(null)}>
                Close
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}

