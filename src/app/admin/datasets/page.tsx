'use client';

import React, { useState } from 'react';
import { Database, Upload, Trash2, CheckCircle, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Dialog, ConfirmDialog } from '@/components/ui/Dialog';
import { Input, Select } from '@/components/ui/Input';
import { useAppState, useAppDispatch, useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';
import { DatasetInfo } from '@/types';

export default function DatasetsPage() {
  const { datasets } = useAppState();
  const dispatch = useAppDispatch();
  const refreshState = useRefreshAppState();
  const toast = useToast();

  const [showImportDialog, setShowImportDialog] = useState(false);
  const [datasetToDelete, setDatasetToDelete] = useState<DatasetInfo | null>(null);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('URL Phishing');
  const [newSource, setNewSource] = useState('SOC Internal Telemetry');
  const [importing, setImporting] = useState(false);

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setImporting(true);
    try {
      const res = await fetch('/api/admin/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim() || `Custom_Corpus_${Date.now()}.jsonl`,
          category: newCategory,
          source: newSource.trim() || 'Admin Upload',
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast('error', 'Import Failed', data.error || 'Could not queue dataset.');
      } else {
        await refreshState();
        setShowImportDialog(false);
        setNewName('');
        toast('success', 'Dataset Imported', 'Training corpus persisted to registry and queued for validation.');
      }
    } catch {
      toast('error', 'Network Error', 'Failed to reach dataset endpoint.');
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteConfirm = () => {
    if (!datasetToDelete) return;
    dispatch({ type: 'DELETE_DATASET', payload: datasetToDelete.id });
    toast('info', 'Dataset Removed', `Corpus ${datasetToDelete.name} deleted from registry.`);
    setDatasetToDelete(null);
  };

  return (
    <AppShell>
      <PageHeader
        title="Training Corpus & Dataset Registry"
        subtitle="Manage corpora for phishing URLs, BEC emails, PE malware binaries, and optical quishing samples."
        actions={
          <Button size="sm" onClick={() => setShowImportDialog(true)} leftIcon={<Upload size={14} />}>
            Import Corpus File
          </Button>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Dataset Governance: Datasets are validated locally for format integrity. No files are uploaded to external training servers in demo mode." />
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Dataset Name</th>
                  <th className="py-3 px-4 font-medium">Domain Category</th>
                  <th className="py-3 px-4 font-medium">Record Count</th>
                  <th className="py-3 px-4 font-medium">Duplicate Rate</th>
                  <th className="py-3 px-4 font-medium">Source Attribution</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Last Modified</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {datasets.map((ds) => (
                  <tr key={ds.id} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-text-primary max-w-xs truncate">{ds.name}</td>
                    <td className="py-3 px-4 text-secondary font-mono uppercase text-[11px]">{ds.category}</td>
                    <td className="py-3 px-4 font-mono font-medium text-text-primary">{ds.recordCount.toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono text-text-muted">{ds.duplicateRatePct}%</td>
                    <td className="py-3 px-4 text-text-muted max-w-[140px] truncate">{ds.source}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={ds.validationStatus} />
                    </td>
                    <td className="py-3 px-4 text-text-muted">{formatDate(ds.lastUpdated)}</td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDatasetToDelete(ds)}
                        className="h-7 w-7 p-0 text-text-muted hover:text-risk-high"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      {/* Import Modal */}
      {showImportDialog && (
        <Dialog
          open={showImportDialog}
          onClose={() => setShowImportDialog(false)}
          title="Import Dataset Corpus"
          className="max-w-md"
        >
          <form onSubmit={handleImportSubmit} className="space-y-4 text-xs">
            <p className="text-text-secondary leading-relaxed">
              Register labeled threat instances (JSONL, CSV, or parquet) into the CyberShield corpus registry.
            </p>
            <Input
              label="Dataset Corpus Name"
              placeholder="Q4_Quishing_QR_Corpus.jsonl"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <Select
              label="Domain Category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              options={[
                { value: 'URL Phishing', label: 'URL Phishing' },
                { value: 'Email BEC', label: 'Email BEC' },
                { value: 'Malware PE', label: 'Malware PE Binaries' },
                { value: 'Image QR Quishing', label: 'Image / QR Quishing' },
              ]}
            />
            <Input
              label="Source Attribution"
              placeholder="SOC Internal Telemetry"
              value={newSource}
              onChange={(e) => setNewSource(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-border-glass">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowImportDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={importing}>
                Queue Ingestion
              </Button>
            </div>
          </form>
        </Dialog>
      )}

      {/* Delete Dialog */}
      {datasetToDelete && (
        <ConfirmDialog
          open={!!datasetToDelete}
          onClose={() => setDatasetToDelete(null)}
          onConfirm={handleDeleteConfirm}
          title="Remove Training Corpus"
          description={`Are you sure you want to remove dataset ${datasetToDelete.name} (${datasetToDelete.recordCount.toLocaleString()} records) from the training registry?`}
          confirmLabel="Remove Corpus"
        />
      )}
    </AppShell>
  );
}

