'use client';

import React, { useState } from 'react';
import { Server, Activity, ShieldCheck, RefreshCw, Key, CheckCircle, AlertTriangle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { useAppState, useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';

export default function IntegrationsPage() {
  const { integrations } = useAppState();
  const refreshState = useRefreshAppState();
  const toast = useToast();

  const [testingId, setTestingId] = useState<string | null>(null);

  const handleTestConnection = async (id: string, name: string) => {
    setTestingId(id);
    try {
      const res = await fetch(`/api/admin/integrations/${encodeURIComponent(id)}/ping`, { method: 'POST' });
      const data = await res.json();
      await refreshState();
      if (res.ok) {
        toast('success', 'Health Check Passed', `${name} responded in ${data.integration?.latencyMs ?? 12} ms.`);
      } else {
        toast('error', 'Ping Failed', data.error || 'Could not reach integration.');
      }
    } catch {
      toast('error', 'Network Error', 'Failed to run integration ping.');
    } finally {
      setTestingId(null);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Multi-Engine & External Threat Integrations"
        subtitle="Manage cloud antivirus clusters, STIX/TAXII threat intelligence pipelines, and neural model serving endpoints."
      />

      <div className="mb-6">
        <DemoBanner message="Connector Status: Simulated multi-engine endpoints. Sensitive API tokens and private keys are never exposed in client bundles." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {integrations.map((integ) => (
          <Card key={integ.id} className="flex flex-col justify-between p-5 space-y-4">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-mono text-xs uppercase px-2 py-0.5 rounded bg-surface-raised border border-border-subtle text-secondary">
                  {integ.category.replace('_', ' ')}
                </span>
                <StatusBadge status={integ.status} />
              </div>

              <h3 className="text-sm font-bold text-text-primary mt-1">{integ.name}</h3>
              <p className="text-xs text-text-muted mt-0.5">{integ.service}</p>
              <p className="text-xs text-text-secondary mt-3 leading-relaxed">{integ.description}</p>
            </div>

            <div className="space-y-3 pt-3 border-t border-border-glass text-xs">
              <div className="flex justify-between font-mono">
                <span className="text-text-muted">Ping Latency:</span>
                <span className="text-text-primary">{integ.latencyMs ? `${integ.latencyMs} ms` : 'N/A'}</span>
              </div>
              <div className="flex justify-between font-mono">
                <span className="text-text-muted">Endpoint:</span>
                <span className="text-text-primary truncate max-w-[160px]" title={integ.endpointMasked}>
                  {integ.endpointMasked}
                </span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-text-muted">Last Heartbeat:</span>
                <span className="text-text-secondary">{formatDate(integ.lastSync)}</span>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs mt-2"
                loading={testingId === integ.id}
                onClick={() => handleTestConnection(integ.id, integ.name)}
                leftIcon={<RefreshCw size={13} />}
              >
                Test Connectivity
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}

