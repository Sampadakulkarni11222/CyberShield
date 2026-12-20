'use client';

import React, { useState, useMemo } from 'react';
import {
  History, Search, Filter, Trash2, Eye, Shield,
  ArrowUpDown, Download, CheckCircle, AlertTriangle
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { RiskBadge } from '@/components/ui/Badge';
import { Dialog, ConfirmDialog } from '@/components/ui/Dialog';
import { ScanResultPanel } from '@/components/scanner/ScanResultPanel';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatRelativeTime, formatDate, getScanCategoryLabel } from '@/lib/utils';
import { ScanRecord, RiskLevel, ScanCategory } from '@/types';

export default function HistoryPage() {
  const { scans } = useAppState();
  const dispatch = useAppDispatch();
  const toast = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'risk_desc'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Selected for viewing / deleting
  const [inspectingScan, setInspectingScan] = useState<ScanRecord | null>(null);
  const [scanToDelete, setScanToDelete] = useState<ScanRecord | null>(null);

  const filteredScans = useMemo(() => {
    return scans.filter((s) => {
      const matchesSearch =
        s.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.scanNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.verdictTitle.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = categoryFilter === 'all' || s.category === categoryFilter;
      const matchesRisk = riskFilter === 'all' || s.riskLevel === riskFilter;

      return matchesSearch && matchesCategory && matchesRisk;
    }).sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      if (sortBy === 'oldest') return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      if (sortBy === 'risk_desc') return b.riskScore - a.riskScore;
      return 0;
    });
  }, [scans, searchTerm, categoryFilter, riskFilter, sortBy]);

  const totalPages = Math.ceil(filteredScans.length / pageSize) || 1;
  const paginatedScans = filteredScans.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleDeleteConfirm = () => {
    if (!scanToDelete) return;
    dispatch({ type: 'DELETE_SCAN', payload: scanToDelete.id });
    toast('info', 'Record Removed', `Scan ${scanToDelete.scanNumber} deleted from session.`);
    setScanToDelete(null);
  };

  const handleExportCsv = () => {
    const headers = ['Scan ID', 'Category', 'Target', 'Risk Level', 'Risk Score', 'Timestamp'];
    const rows = filteredScans.map((s) => [
      s.scanNumber,
      s.category,
      `"${s.target.replace(/"/g, '""')}"`,
      s.riskLevel,
      s.riskScore,
      s.timestamp,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cybershield-scans-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast('success', 'CSV Exported', `Saved ${filteredScans.length} records to CSV.`);
  };

  return (
    <AppShell>
      <PageHeader
        title="Inspection History"
        subtitle="Review, filter, and audit all previously evaluated links, messages, emails, files, and media."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={filteredScans.length === 0}
            leftIcon={<Download size={14} />}
          >
            Export CSV
          </Button>
        }
      />

      <div className="mb-6">
        <DemoBanner message="History Storage: Scan records are persisted in Supabase PostgreSQL and scoped strictly to your signed-in account. Deleting a record removes it permanently." />
      </div>

      {/* Filter and Search Bar */}
      <Card className="mb-6">
        <CardBody className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                id="history-search"
                name="history-search"
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search target, scan ID, or verdict..."
                className="w-full rounded-lg bg-surface-raised border border-border-glass text-text-primary text-xs h-9 pl-9 pr-3 focus:outline-none focus:border-primary/50"
              />
            </div>

            <Select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'all', label: 'All Categories' },
                { value: 'url', label: 'URL / Website' },
                { value: 'email', label: 'Email Phishing' },
                { value: 'whatsapp', label: 'WhatsApp' },
                { value: 'file', label: 'File Analysis' },
                { value: 'image', label: 'Image & QR' },
                { value: 'video', label: 'Video Safety' },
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
                { value: 'all', label: 'All Risk Levels' },
                { value: 'high', label: 'High Risk' },
                { value: 'medium', label: 'Medium Risk' },
                { value: 'low', label: 'Low Risk' },
                { value: 'inconclusive', label: 'Inconclusive' },
              ]}
              className="h-9 text-xs"
            />

            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              options={[
                { value: 'newest', label: 'Sort: Newest First' },
                { value: 'oldest', label: 'Sort: Oldest First' },
                { value: 'risk_desc', label: 'Sort: Highest Risk Score' },
              ]}
              className="h-9 text-xs"
            />
          </div>
        </CardBody>
      </Card>

      {/* Scans Table */}
      <Card>
        <CardBody className="p-0">
          {filteredScans.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={<History size={32} />}
                title="No scan records match your query"
                description={
                  searchTerm || categoryFilter !== 'all' || riskFilter !== 'all'
                    ? 'Try clearing filters or adjusting your search term.'
                    : 'Submit a link or file to start generating threat records.'
                }
                action={
                  (searchTerm || categoryFilter !== 'all' || riskFilter !== 'all') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSearchTerm('');
                        setCategoryFilter('all');
                        setRiskFilter('all');
                      }}
                    >
                      Reset Filters
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                  <tr>
                    <th className="py-3 px-4 font-medium">Scan ID</th>
                    <th className="py-3 px-4 font-medium">Target</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Verdict</th>
                    <th className="py-3 px-4 font-medium">Score</th>
                    <th className="py-3 px-4 font-medium">Timestamp</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {paginatedScans.map((scan) => (
                    <tr
                      key={scan.id}
                      className="hover:bg-surface-raised/40 transition-colors cursor-pointer group"
                      onClick={() => setInspectingScan(scan)}
                    >
                      <td className="py-3 px-4 font-mono text-primary font-medium">{scan.scanNumber}</td>
                      <td className="py-3 px-4 max-w-xs md:max-w-sm truncate text-text-primary font-medium" title={scan.target}>
                        {scan.targetDisplay}
                      </td>
                      <td className="py-3 px-4 capitalize text-text-secondary">
                        {getScanCategoryLabel(scan.category)}
                      </td>
                      <td className="py-3 px-4">
                        <RiskBadge risk={scan.riskLevel} size="sm" />
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <span className={scan.riskScore > 75 ? 'text-risk-high font-bold' : scan.riskScore > 35 ? 'text-risk-medium' : 'text-risk-low'}>
                          {scan.riskScore}/100
                        </span>
                      </td>
                      <td className="py-3 px-4 text-text-muted">{formatRelativeTime(scan.timestamp)}</td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setInspectingScan(scan)}
                            className="h-7 w-7 p-0"
                            title="View Full Report"
                          >
                            <Eye size={13} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setScanToDelete(scan)}
                            className="h-7 w-7 p-0 text-text-muted hover:text-risk-high hover:bg-risk-high/10"
                            title="Delete Record"
                          >
                            <Trash2 size={13} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-border-glass flex items-center justify-between text-xs text-text-muted">
              <span>
                Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filteredScans.length)} of {filteredScans.length} records
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="h-7 px-2.5"
                >
                  Previous
                </Button>
                <span className="px-2 font-mono">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="h-7 px-2.5"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Full Scan Report Modal */}
      {inspectingScan && (
        <Dialog
          open={!!inspectingScan}
          onClose={() => setInspectingScan(null)}
          title={`Forensic Scan Dossier: ${inspectingScan.scanNumber}`}
          className="max-w-4xl"
        >
          <div className="max-h-[75vh] overflow-y-auto pr-1">
            <ScanResultPanel scan={inspectingScan} />
          </div>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog */}
      {scanToDelete && (
        <ConfirmDialog
          open={!!scanToDelete}
          onClose={() => setScanToDelete(null)}
          onConfirm={handleDeleteConfirm}
          title="Delete Scan Record"
          description={`Are you sure you want to permanently remove scan record ${scanToDelete.scanNumber} (${scanToDelete.targetDisplay}) from your session history?`}
          confirmLabel="Delete Record"
        />
      )}
    </AppShell>
  );
}
