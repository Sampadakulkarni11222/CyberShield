'use client';

import React, { useState } from 'react';
import { Briefcase, AlertTriangle, Clock, User, CheckCircle, Search, ChevronRight, Plus } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Select, Textarea } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { formatDate, formatRelativeTime, generateId } from '@/lib/utils';
import { AnalystCase } from '@/types';

export default function CaseManagementPage() {
  const { cases } = useAppState();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [selectedCase, setSelectedCase] = useState<AnalystCase | null>(null);
  const [newTimelineNote, setNewTimelineNote] = useState('');

  const filtered = cases.filter((c) => {
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchPriority = priorityFilter === 'all' || c.priority === priorityFilter;
    return matchStatus && matchPriority;
  });

  const handleStatusUpdate = (caseId: string, newStatus: AnalystCase['status']) => {
    dispatch({
      type: 'UPDATE_CASE',
      payload: {
        id: caseId,
        status: newStatus,
        updatedAt: new Date().toISOString(),
      },
    });
    if (selectedCase && selectedCase.id === caseId) {
      setSelectedCase({ ...selectedCase, status: newStatus });
    }
    toast('success', 'Case Status Updated', `Case ${caseId} changed to ${newStatus}.`);
  };

  const handleAddTimelineEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !newTimelineNote.trim()) return;

    const entry = {
      id: generateId(),
      timestamp: new Date().toISOString(),
      author: user?.name || 'Sarah Jenkins',
      action: 'Analyst Case Note',
      details: newTimelineNote.trim(),
    };

    const updatedTimeline = [...selectedCase.timeline, entry];

    dispatch({
      type: 'UPDATE_CASE',
      payload: {
        id: selectedCase.id,
        timeline: updatedTimeline,
        updatedAt: new Date().toISOString(),
      },
    });

    setSelectedCase({
      ...selectedCase,
      timeline: updatedTimeline,
    });

    setNewTimelineNote('');
    toast('info', 'Case Log Updated', 'Added entry to case audit timeline.');
  };

  return (
    <AppShell>
      <PageHeader
        title="Incident & Case Management"
        subtitle="Coordinate cross-vector campaigns, consolidate related scans, and track active remediation workflows."
      />

      <div className="mb-6">
        <DemoBanner message="Incident Response Console: Cases track related threat campaigns across multiple user scans. Changes update local incident records." />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Case Statuses' },
              { value: 'open', label: 'Open' },
              { value: 'investigating', label: 'Under Investigation' },
              { value: 'escalated', label: 'Escalated to IR' },
              { value: 'closed', label: 'Closed / Mitigated' },
            ]}
            className="h-9 text-xs w-44"
          />
          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Priority Levels' },
              { value: 'critical', label: 'Critical' },
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
            className="h-9 text-xs w-40"
          />
        </div>
        <span className="text-xs text-text-muted">{filtered.length} active SOC cases</span>
      </div>

      {/* Cases Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((c) => (
          <Card
            key={c.id}
            onClick={() => setSelectedCase(c)}
            className="hover:border-primary/40 transition-all flex flex-col justify-between"
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-bold text-primary">{c.id}</span>
                <div className="flex gap-1.5">
                  <StatusBadge status={c.priority} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
              <h3 className="text-sm font-semibold text-text-primary line-clamp-2">{c.title}</h3>
            </CardHeader>
            <CardBody className="pt-0 space-y-3">
              <p className="text-xs text-text-secondary line-clamp-3 leading-relaxed">{c.findingsSummary}</p>

              <div className="pt-3 border-t border-border-glass text-[11px] text-text-muted flex justify-between items-center">
                <span>Lead: <strong className="text-text-primary">{c.assignedTo}</strong></span>
                <span>{c.relatedScanIds.length} linked scans</span>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Case Details Dialog */}
      {selectedCase && (
        <Dialog
          open={!!selectedCase}
          onClose={() => setSelectedCase(null)}
          title={`SOC Case: ${selectedCase.id}`}
          className="max-w-3xl"
        >
          <div className="space-y-5 text-xs max-h-[75vh] overflow-y-auto pr-1">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <StatusBadge status={selectedCase.priority} />
                <StatusBadge status={selectedCase.status} />
                <span className="text-text-muted">· Assigned to: <strong className="text-text-primary">{selectedCase.assignedTo}</strong></span>
              </div>
              <h3 className="text-base font-bold text-text-primary">{selectedCase.title}</h3>
              <p className="text-text-secondary mt-1.5 leading-relaxed">{selectedCase.findingsSummary}</p>
            </div>

            {/* Linked Scans Strip */}
            <div className="p-3 rounded-lg bg-surface border border-border-glass">
              <span className="text-[10px] uppercase font-mono text-text-muted block mb-1.5">Correlated Scan Artifacts</span>
              <div className="flex flex-wrap gap-2">
                {selectedCase.relatedScanIds.map((sid) => (
                  <span key={sid} className="px-2 py-0.5 rounded bg-surface-raised border border-border-subtle font-mono text-primary text-[11px]">
                    {sid}
                  </span>
                ))}
              </div>
            </div>

            {/* Status Changer */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-raised border border-border-subtle">
              <span className="font-semibold text-text-primary">Update Lifecycle Status:</span>
              <div className="flex gap-2">
                {(['open', 'investigating', 'escalated', 'closed'] as const).map((st) => (
                  <Button
                    key={st}
                    variant={selectedCase.status === st ? 'primary' : 'ghost'}
                    size="sm"
                    className="capitalize text-xs h-7 px-2.5"
                    onClick={() => handleStatusUpdate(selectedCase.id, st)}
                  >
                    {st}
                  </Button>
                ))}
              </div>
            </div>

            {/* Activity Timeline */}
            <div>
              <h4 className="font-semibold text-text-primary mb-3">Case Forensic Timeline</h4>
              <div className="space-y-2.5 pl-2 border-l border-border-glass">
                {selectedCase.timeline.map((item) => (
                  <div key={item.id} className="relative pl-4 space-y-0.5">
                    <div className="absolute -left-[5px] top-1 size-2 rounded-full bg-primary" />
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-text-primary">{item.action} — {item.author}</span>
                      <span className="text-text-muted">{formatRelativeTime(item.timestamp)}</span>
                    </div>
                    {item.details && <p className="text-text-secondary text-xs">{item.details}</p>}
                  </div>
                ))}
              </div>
            </div>

            {/* Add Timeline Note */}
            <form onSubmit={handleAddTimelineEntry} className="space-y-2 pt-3 border-t border-border-glass">
              <Textarea
                placeholder="Append update, stakeholder notification, or remediation note..."
                value={newTimelineNote}
                onChange={(e) => setNewTimelineNote(e.target.value)}
                rows={2}
                className="text-xs"
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm">
                  Add Case Log
                </Button>
              </div>
            </form>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}

