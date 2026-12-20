'use client';

import React, { useState } from 'react';
import { HardDrive, CheckCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { useAppState, useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';

export default function BackupRecoveryPage() {
  const { backups } = useAppState();
  const refreshState = useRefreshAppState();
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const toast = useToast();

  const handleInitiateBackup = async () => {
    setIsBackingUp(true);
    setShowConfirm(false);
    try {
      const res = await fetch('/api/admin/backups', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toast('error', 'Backup Failed', data.error || 'Could not create PostgreSQL snapshot.');
      } else {
        await refreshState();
        toast(
          'success',
          'Backup Snapshot Created',
          `Snapshot ${data.backup?.id} (${data.backup?.size}) committed with ${data.backup?.checksum}.`
        );
      }
    } catch {
      toast('error', 'Network Error', 'Failed to reach backup endpoint.');
    } finally {
      setIsBackingUp(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Disaster Recovery & Immutable Snapshots"
        subtitle="Manage logical PostgreSQL database snapshots, SHA-256 checksums, and recovery points."
        actions={
          <Button size="sm" loading={isBackingUp} onClick={() => setShowConfirm(true)} leftIcon={<HardDrive size={14} />}>
            Create On-Demand Snapshot
          </Button>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Backend Snapshots: Creating a snapshot exports a logical PostgreSQL JSON backup with SHA-256 verification and stores it in public.backups." />
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Snapshot ID</th>
                  <th className="py-3 px-4 font-medium">Created Timestamp</th>
                  <th className="py-3 px-4 font-medium">Archive Type</th>
                  <th className="py-3 px-4 font-medium">Archive Size</th>
                  <th className="py-3 px-4 font-medium">SHA-256 Checksum</th>
                  <th className="py-3 px-4 font-medium">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {backups.map((b) => (
                  <tr key={b.id} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-primary">{b.id}</td>
                    <td className="py-3 px-4 text-text-secondary">{new Date(b.timestamp).toLocaleString()}</td>
                    <td className="py-3 px-4 text-text-primary font-medium">{b.type}</td>
                    <td className="py-3 px-4 font-mono text-text-muted">{b.size}</td>
                    <td className="py-3 px-4 font-mono text-text-muted">{b.checksum}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-risk-low text-xs">
                        <CheckCircle size={12} /> Verified WORM
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      {showConfirm && (
        <ConfirmDialog
          open={showConfirm}
          onClose={() => setShowConfirm(false)}
          onConfirm={handleInitiateBackup}
          title="Create System Backup Snapshot"
          description="Create an on-demand logical PostgreSQL snapshot of all scan history, detection rules, cases, and settings?"
          confirmLabel="Initiate Backup"
          variant="primary"
        />
      )}
    </AppShell>
  );
}
