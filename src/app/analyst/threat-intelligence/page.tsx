'use client';

import React, { useState, useMemo } from 'react';
import { AlertTriangle, Search, Filter, ShieldAlert, Plus, ExternalLink, Database } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { RiskBadge, StatusBadge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { useAppState, useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';
import { ThreatIntelIndicator } from '@/types';

export default function ThreatIntelligencePage() {
  const { threatIntel } = useAppState();
  const refreshState = useRefreshAppState();
  const toast = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [newIoc, setNewIoc] = useState({
    indicator: '',
    type: 'domain' as ThreatIntelIndicator['type'],
    risk: 'high' as ThreatIntelIndicator['risk'],
    associatedCampaign: '',
    notes: '',
  });

  const handleStatusChange = async (id: string, nextStatus: ThreatIntelIndicator['status']) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/analyst/threat-intel/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast('error', 'IOC Update Failed', data.error || 'Could not update indicator state.');
        return;
      }
      await refreshState();
      toast('success', 'IOC Status Updated', `Indicator moved to "${nextStatus}".`);
    } catch {
      toast('error', 'Network Error', 'Failed to update IOC status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddIoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIoc.indicator.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/analyst/threat-intel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newIoc),
      });
      if (!res.ok) {
        const data = await res.json();
        toast('error', 'Failed to Add IOC', data.error || 'Could not save indicator.');
      } else {
        await refreshState();
        setAddOpen(false);
        setNewIoc({ indicator: '', type: 'domain', risk: 'high', associatedCampaign: '', notes: '' });
        toast('success', 'IOC Added', 'New indicator is now active in the live threat-intel matcher.');
      }
    } catch {
      toast('error', 'Network Error', 'Failed to save threat indicator.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    return threatIntel.filter((ti) => {
      const matchSearch =
        ti.indicator.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ti.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (ti.associatedCampaign && ti.associatedCampaign.toLowerCase().includes(searchTerm.toLowerCase())) ||
        ti.notes.toLowerCase().includes(searchTerm.toLowerCase());

      const matchType = typeFilter === 'all' || ti.type === typeFilter;
      const matchRisk = riskFilter === 'all' || ti.risk === riskFilter;
      const matchStatus = statusFilter === 'all' || ti.status === statusFilter;

      return matchSearch && matchType && matchRisk && matchStatus;
    });
  }, [threatIntel, searchTerm, typeFilter, riskFilter, statusFilter]);

  return (
    <AppShell>
      <PageHeader
        title="Threat Intelligence Telemetry"
        subtitle="Global indicators of compromise (IOCs), malicious C2 domains, dropper hashes, and campaign correlations."
        actions={
          <Button size="sm" onClick={() => setAddOpen(true)} leftIcon={<Plus size={14} />}>
            Add IOC Indicator
          </Button>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Demonstration Threat Telemetry: Indicators shown are simulated IOCs modeled after real-world attack campaigns. No live commercial threat feed subscription is currently connected." />
      </div>

      {/* Filter and Search */}
      <Card className="mb-6">
        <CardBody className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                id="threat-intel-search"
                name="threat-intel-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search indicator, hash, campaign..."
                className="w-full rounded-lg bg-surface-raised border border-border-glass text-text-primary text-xs h-9 pl-9 pr-3 focus:outline-none focus:border-primary/50"
              />
            </div>

            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Indicator Types' },
                { value: 'domain', label: 'Domain Hostnames' },
                { value: 'url', label: 'Specific URLs' },
                { value: 'ipv4', label: 'IPv4 Addresses' },
                { value: 'sha256', label: 'SHA-256 Hashes' },
              ]}
              className="h-9 text-xs"
            />

            <Select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Risk Ratings' },
                { value: 'high', label: 'High Risk' },
                { value: 'medium', label: 'Medium Risk' },
                { value: 'inconclusive', label: 'Inconclusive' },
              ]}
              className="h-9 text-xs"
            />

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Indicator States' },
                { value: 'active', label: 'Active Threat' },
                { value: 'monitoring', label: 'Under Monitoring' },
                { value: 'deprecated', label: 'Deprecated / Sinkholed' },
              ]}
              className="h-9 text-xs"
            />
          </div>
        </CardBody>
      </Card>

      {/* IOC Table */}
      <Card>
        <CardBody className="p-0">
          {filtered.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={<Database size={32} />}
                title="No threat indicators found"
                description="Adjust search parameters or clear filters."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                  <tr>
                    <th className="py-3 px-4 font-medium">Indicator (IOC)</th>
                    <th className="py-3 px-4 font-medium">Type</th>
                    <th className="py-3 px-4 font-medium">Risk</th>
                    <th className="py-3 px-4 font-medium">Confidence</th>
                    <th className="py-3 px-4 font-medium">Associated Campaign</th>
                    <th className="py-3 px-4 font-medium">Source Feed</th>
                    <th className="py-3 px-4 font-medium">Last Updated</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">State Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filtered.map((ti) => (
                    <tr key={ti.id} className="hover:bg-surface-raised/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-text-primary max-w-xs truncate" title={ti.indicator}>
                        {ti.indicator}
                      </td>
                      <td className="py-3 px-4 uppercase font-mono text-[11px] text-secondary">
                        {ti.type}
                      </td>
                      <td className="py-3 px-4">
                        <RiskBadge risk={ti.risk} size="sm" />
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-text-primary">
                        {ti.confidenceScore}%
                      </td>
                      <td className="py-3 px-4 text-text-secondary truncate max-w-[160px]">
                        {ti.associatedCampaign || '—'}
                      </td>
                      <td className="py-3 px-4 text-text-muted truncate max-w-[160px]">{ti.source}</td>
                      <td className="py-3 px-4 text-text-muted">{formatDate(ti.lastUpdated)}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={ti.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <select
                          id={`ioc-status-${ti.id}`}
                          name={`ioc-status-${ti.id}`}
                          aria-label={`Status for ${ti.indicator}`}
                          value={ti.status}
                          disabled={updatingId === ti.id}
                          onChange={(e) => handleStatusChange(ti.id, e.target.value as ThreatIntelIndicator['status'])}
                          className="rounded-md bg-surface-raised border border-border-glass text-text-primary text-[11px] px-2 py-1 focus:outline-none focus:border-primary/50"
                        >
                          <option value="active">Active</option>
                          <option value="monitoring">Monitoring</option>
                          <option value="deprecated">Deprecated</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Threat Intelligence Indicator (IOC)"
        description="Added indicators are actively cross-referenced by URL, File, and QR scanners."
      >
        <form onSubmit={handleAddIoc} className="space-y-4 text-xs">
          <Input
            label="Indicator Value (Domain, URL, IPv4, or SHA-256)"
            placeholder="malicious-paypal-verify.com"
            value={newIoc.indicator}
            onChange={(e) => setNewIoc((p) => ({ ...p, indicator: e.target.value }))}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Indicator Type"
              value={newIoc.type}
              onChange={(e) => setNewIoc((p) => ({ ...p, type: e.target.value as ThreatIntelIndicator['type'] }))}
              options={[
                { value: 'domain', label: 'Domain' },
                { value: 'url', label: 'URL' },
                { value: 'ipv4', label: 'IPv4' },
                { value: 'sha256', label: 'SHA-256' },
              ]}
            />
            <Select
              label="Risk Level"
              value={newIoc.risk}
              onChange={(e) => setNewIoc((p) => ({ ...p, risk: e.target.value as ThreatIntelIndicator['risk'] }))}
              options={[
                { value: 'high', label: 'High Risk' },
                { value: 'medium', label: 'Medium Risk' },
                { value: 'low', label: 'Low Risk' },
              ]}
            />
          </div>
          <Input
            label="Associated Campaign (Optional)"
            placeholder="Operation SilentPayroll"
            value={newIoc.associatedCampaign}
            onChange={(e) => setNewIoc((p) => ({ ...p, associatedCampaign: e.target.value }))}
          />
          <Textarea
            label="Analyst Notes"
            placeholder="Describe IOC behavior or telemetry attribution..."
            value={newIoc.notes}
            onChange={(e) => setNewIoc((p) => ({ ...p, notes: e.target.value }))}
            rows={3}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-border-glass">
            <Button type="button" variant="ghost" size="sm" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Save IOC
            </Button>
          </div>
        </form>
      </Dialog>
    </AppShell>
  );
}

