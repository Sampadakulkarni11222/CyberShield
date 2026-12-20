'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Filter, Eye, ShieldAlert, ArrowUpDown, ChevronRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge, RiskBadge } from '@/components/ui/Badge';
import { useAppState } from '@/lib/store';
import { formatRelativeTime, formatDate, getScanCategoryLabel } from '@/lib/utils';
import { InvestigationRecord, ReviewStatus, RiskLevel } from '@/types';

export default function InvestigationsQueuePage() {
  const { investigations } = useAppState();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const filtered = useMemo(() => {
    return investigations.filter((inv) => {
      const matchSearch =
        inv.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.assignedAnalyst.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.tags.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchRisk = riskFilter === 'all' || inv.riskLevel === riskFilter;
      const matchStatus = statusFilter === 'all' || inv.reviewStatus === statusFilter;
      const matchType = typeFilter === 'all' || inv.scanType === typeFilter;

      return matchSearch && matchRisk && matchStatus && matchType;
    });
  }, [investigations, searchTerm, riskFilter, statusFilter, typeFilter]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <AppShell>
      <PageHeader
        title="Security Investigation Queue"
        subtitle="Active threat investigations, forensic telemetry dossiers, and analyst review workflows."
      />

      <div className="mb-6">
        <DemoBanner message="Investigation records reference real mock scans. Analyst status changes and triage notes update the active local state immediately." />
      </div>

      {/* Filter and Search Controls */}
      <Card className="mb-6">
        <CardBody className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                id="investigations-search"
                name="investigations-search"
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search target, ID, analyst, tag..."
                className="w-full rounded-lg bg-surface-raised border border-border-glass text-text-primary text-xs h-9 pl-9 pr-3 focus:outline-none focus:border-primary/50"
              />
            </div>

            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'all', label: 'All Review Statuses' },
                { value: 'needs_review', label: 'Needs Review' },
                { value: 'confirmed_threat', label: 'Confirmed Threat' },
                { value: 'false_positive', label: 'False Positive' },
                { value: 'inconclusive', label: 'Inconclusive' },
              ]}
              className="h-9 text-xs"
            />

            <Select
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'all', label: 'All Risk Classifications' },
                { value: 'high', label: 'High Risk' },
                { value: 'medium', label: 'Medium Risk' },
                { value: 'low', label: 'Low Risk' },
                { value: 'inconclusive', label: 'Inconclusive' },
              ]}
              className="h-9 text-xs"
            />

            <Select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'all', label: 'All Scan Categories' },
                { value: 'url', label: 'URL / Domain' },
                { value: 'email', label: 'Email Phishing' },
                { value: 'whatsapp', label: 'WhatsApp' },
                { value: 'file', label: 'File Analysis' },
                { value: 'image', label: 'Image & QR' },
                { value: 'video', label: 'Video Safety' },
              ]}
              className="h-9 text-xs"
            />
          </div>
        </CardBody>
      </Card>

      {/* Table */}
      <Card>
        <CardBody className="p-0">
          {filtered.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={<Search size={32} />}
                title="No investigations match your filters"
                description="Try resetting your search query or broadening the filter options."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                  <tr>
                    <th className="py-3 px-4 font-medium">Inv ID</th>
                    <th className="py-3 px-4 font-medium">Flagged Target</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Risk</th>
                    <th className="py-3 px-4 font-medium">Review Status</th>
                    <th className="py-3 px-4 font-medium">Assigned Analyst</th>
                    <th className="py-3 px-4 font-medium">Last Activity</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {paginated.map((inv) => (
                    <tr
                      key={inv.id}
                      className="hover:bg-surface-raised/40 transition-colors cursor-pointer group"
                      onClick={() => router.push(`/analyst/investigations/${inv.id}`)}
                    >
                      <td className="py-3 px-4 font-mono text-primary font-medium">{inv.id.toUpperCase()}</td>
                      <td className="py-3 px-4 max-w-xs md:max-w-sm truncate text-text-primary font-medium" title={inv.target}>
                        {inv.target}
                      </td>
                      <td className="py-3 px-4 capitalize text-text-secondary">
                        {getScanCategoryLabel(inv.scanType)}
                      </td>
                      <td className="py-3 px-4">
                        <RiskBadge risk={inv.riskLevel} size="sm" />
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={inv.reviewStatus} />
                      </td>
                      <td className="py-3 px-4 text-text-secondary truncate max-w-[140px]">{inv.assignedAnalyst}</td>
                      <td className="py-3 px-4 text-text-muted">{formatRelativeTime(inv.lastActivity)}</td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <Link href={`/analyst/investigations/${inv.id}`}>
                          <Button variant="ghost" size="sm" className="h-7 text-xs px-2.5">
                            Inspect Dossier
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </AppShell>
  );
}

