'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Shield, AlertTriangle, CheckCircle, Clock,
  FileText, MessageSquare, Send, User, Tag, Plus, Check
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Select, Textarea } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge, RiskBadge } from '@/components/ui/Badge';
import { ScanResultPanel } from '@/components/scanner/ScanResultPanel';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { formatDate, formatRelativeTime, generateId } from '@/lib/utils';
import { ReviewStatus, InvestigationRecord } from '@/types';

export default function InvestigationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { investigations } = useAppState();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const toast = useToast();

  const investigation = investigations.find((i) => i.id.toLowerCase() === id?.toLowerCase());

  const [newNote, setNewNote] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<ReviewStatus>(
    investigation?.reviewStatus || 'needs_review'
  );
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  if (!investigation) {
    return (
      <AppShell>
        <div className="py-12 text-center space-y-4">
          <h2 className="text-lg font-bold text-text-primary">Investigation Dossier Not Found</h2>
          <p className="text-xs text-text-muted">The requested dossier ID ({id}) does not exist in local session telemetry.</p>
          <Link href="/analyst/investigations">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft size={14} />}>
              Return to Queue
            </Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const handleStatusChange = (status: ReviewStatus) => {
    setSelectedStatus(status);
    dispatch({
      type: 'UPDATE_INVESTIGATION',
      payload: {
        id: investigation.id,
        reviewStatus: status,
        lastActivity: new Date().toISOString(),
      },
    });
    toast('success', 'Status Updated', `Dossier ${investigation.id} marked as ${status.replace('_', ' ')}.`);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    const noteObj = {
      id: generateId(),
      author: user?.name || 'Sarah Jenkins',
      role: user?.department || 'Senior Threat Intel',
      timestamp: new Date().toISOString(),
      text: newNote.trim(),
    };

    dispatch({
      type: 'UPDATE_INVESTIGATION',
      payload: {
        id: investigation.id,
        notes: [...investigation.notes, noteObj],
        lastActivity: new Date().toISOString(),
      },
    });

    setNewNote('');
    toast('info', 'Analyst Note Recorded', 'Appended note to forensic timeline.');
  };

  return (
    <AppShell>
      {/* Breadcrumb Header */}
      <div className="mb-4">
        <Link
          href="/analyst/investigations"
          className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} />
          <span>Back to Investigation Queue</span>
        </Link>
      </div>

      <PageHeader
        title={`Investigation Dossier: ${investigation.id.toUpperCase()}`}
        subtitle={`Target: ${investigation.target}`}
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted font-medium">Triage Verdict:</span>
            <select
              value={selectedStatus}
              onChange={(e) => handleStatusChange(e.target.value as ReviewStatus)}
              className="bg-surface-raised border border-border-glass rounded-lg text-xs font-semibold px-3 py-1.5 text-text-primary focus:outline-none focus:border-primary/50"
            >
              <option value="needs_review">Needs Review</option>
              <option value="confirmed_threat">Confirmed Threat</option>
              <option value="false_positive">False Positive</option>
              <option value="inconclusive">Inconclusive</option>
            </select>
          </div>
        }
      />

      <div className="mb-6">
        <DemoBanner message="Analyst Workspace: Status changes and notes persist directly to local state. Submitting a note appends directly to the forensic chain-of-custody." />
      </div>

      {/* Meta Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 p-4 rounded-xl bg-surface border border-border-glass text-xs">
        <div>
          <span className="text-text-muted block text-[10px] uppercase font-mono">Assigned Lead</span>
          <span className="font-semibold text-text-primary">{investigation.assignedAnalyst}</span>
        </div>
        <div>
          <span className="text-text-muted block text-[10px] uppercase font-mono">First Seen</span>
          <span className="text-text-secondary">{formatDate(investigation.firstSeen)}</span>
        </div>
        <div>
          <span className="text-text-muted block text-[10px] uppercase font-mono">Priority Tier</span>
          <StatusBadge status={investigation.priority} />
        </div>
        <div>
          <span className="text-text-muted block text-[10px] uppercase font-mono">Risk Classification</span>
          <RiskBadge risk={investigation.riskLevel} size="sm" />
        </div>
      </div>

      {/* Tags Strip */}
      <div className="flex flex-wrap items-center gap-1.5 mb-6">
        <span className="text-text-muted text-xs flex items-center gap-1 mr-1">
          <Tag size={12} /> Tags:
        </span>
        {investigation.tags.map((t) => (
          <span key={t} className="px-2 py-0.5 rounded bg-surface-raised border border-border-subtle text-[11px] text-text-secondary">
            {t}
          </span>
        ))}
      </div>

      {/* Investigation Details & Timeline Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dossier Scan Report (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-text-primary">Underlying Forensic Scan Report</h3>
              <p className="text-xs text-text-muted">Associated scan artifact: {investigation.scanRecord.scanNumber}</p>
            </CardHeader>
            <CardBody className="p-4">
              <ScanResultPanel scan={investigation.scanRecord} />
            </CardBody>
          </Card>
        </div>

        {/* Analyst Notes & Activity Timeline (1 col) */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-text-primary">Forensic Analyst Notes</h3>
              <p className="text-xs text-text-muted">Chain-of-custody logs and triage observations</p>
            </CardHeader>
            <CardBody className="p-4 space-y-4">
              {/* Existing notes */}
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {investigation.notes.length === 0 ? (
                  <p className="text-xs text-text-muted py-3 text-center">No analyst notes recorded yet.</p>
                ) : (
                  investigation.notes.map((note) => (
                    <div key={note.id} className="p-3 rounded-lg bg-surface-raised border border-border-subtle space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-text-primary">{note.author}</span>
                        <span className="text-text-muted">{formatRelativeTime(note.timestamp)}</span>
                      </div>
                      <p className="text-xs text-text-secondary leading-relaxed">{note.text}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="space-y-2 pt-2 border-t border-border-glass">
                <Textarea
                  placeholder="Record forensic observation, registrar contact, or sandbox findings..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={3}
                  className="text-xs"
                />
                <Button type="submit" size="sm" className="w-full" leftIcon={<Send size={13} />}>
                  Append Analyst Note
                </Button>
              </form>
            </CardBody>
          </Card>

          {/* Verdict Explanation Card */}
          {investigation.verdictExplanation && (
            <Card>
              <CardHeader>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Incident Verdict Rationale</h4>
              </CardHeader>
              <CardBody className="p-4 text-xs text-text-secondary leading-relaxed">
                {investigation.verdictExplanation}
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </AppShell>
  );
}

