'use client';

import React, { useState } from 'react';
import { Flag, CheckCircle, XCircle, Search, Filter, ShieldCheck, AlertCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Select, Textarea } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge, RiskBadge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';
import { FalsePositiveReport } from '@/types';

export default function FalsePositivesPage() {
  const { falsePositives } = useAppState();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedReport, setSelectedReport] = useState<FalsePositiveReport | null>(null);
  const [analystDecisionNotes, setAnalystDecisionNotes] = useState('');

  const filtered = falsePositives.filter((fp) => {
    return statusFilter === 'all' || fp.status === statusFilter;
  });

  const handleDecision = (decision: 'approved' | 'rejected') => {
    if (!selectedReport) return;

    dispatch({
      type: 'UPDATE_FALSE_POSITIVE',
      payload: {
        id: selectedReport.id,
        status: decision,
        analystDecisionNotes: analystDecisionNotes.trim() || (decision === 'approved' ? 'Allowlisted in enterprise policy.' : 'Reaffirmed as high risk.'),
        reviewedBy: user?.name || 'David Chen',
        reviewedAt: new Date().toISOString(),
      },
    });

    toast(
      decision === 'approved' ? 'success' : 'error',
      `Appeal ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
      `False positive report ${selectedReport.id} decision committed locally.`
    );
    setSelectedReport(null);
    setAnalystDecisionNotes('');
  };

  return (
    <AppShell>
      <PageHeader
        title="False-Positive Appeals Review"
        subtitle="Validate user reported over-detections, inspect business justifications, and adjust exception allowlists."
      />

      <div className="mb-6">
        <DemoBanner message="Analyst Overrule Workflow: Deciding an appeal updates the demonstration dataset and records the analyst signature into the audit trail." />
      </div>

      {/* Filter */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Report Statuses' },
              { value: 'pending', label: 'Pending Review' },
              { value: 'approved', label: 'Approved (False Positive)' },
              { value: 'rejected', label: 'Rejected (Threat Reaffirmed)' },
            ]}
            className="h-9 text-xs w-48"
          />
        </div>
        <span className="text-xs text-text-muted">{filtered.length} total submissions</span>
      </div>

      {/* Reports Table */}
      <Card>
        <CardBody className="p-0">
          {filtered.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={<Flag size={32} />}
                title="No false-positive appeals match filter"
                description="All reported items have been addressed or no submissions exist."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                  <tr>
                    <th className="py-3 px-4 font-medium">Report ID</th>
                    <th className="py-3 px-4 font-medium">Submitted Target</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Original Verdict</th>
                    <th className="py-3 px-4 font-medium">Submitted By</th>
                    <th className="py-3 px-4 font-medium">Submission Time</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filtered.map((fp) => (
                    <tr
                      key={fp.id}
                      className="hover:bg-surface-raised/40 transition-colors cursor-pointer group"
                      onClick={() => {
                        setSelectedReport(fp);
                        setAnalystDecisionNotes(fp.analystDecisionNotes || '');
                      }}
                    >
                      <td className="py-3 px-4 font-mono text-secondary font-medium">{fp.id}</td>
                      <td className="py-3 px-4 max-w-xs truncate text-text-primary font-medium" title={fp.target}>
                        {fp.target}
                      </td>
                      <td className="py-3 px-4 uppercase text-text-secondary">{fp.category}</td>
                      <td className="py-3 px-4">
                        <RiskBadge risk={fp.originalClassification} size="sm" />
                      </td>
                      <td className="py-3 px-4 text-text-secondary">{fp.submittedBy}</td>
                      <td className="py-3 px-4 text-text-muted">{formatDate(fp.submittedAt)}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={fp.status} />
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedReport(fp);
                            setAnalystDecisionNotes(fp.analystDecisionNotes || '');
                          }}
                          className="h-7 text-xs px-2.5"
                        >
                          Review Appeal
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Review Dialog */}
      {selectedReport && (
        <Dialog
          open={!!selectedReport}
          onClose={() => setSelectedReport(null)}
          title={`False-Positive Dossier: ${selectedReport.id}`}
          className="max-w-2xl"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-surface border border-border-glass space-y-2">
              <div className="flex justify-between">
                <span className="text-text-muted">Target Asset:</span>
                <span className="font-mono text-text-primary font-medium">{selectedReport.target}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Original Classification:</span>
                <RiskBadge risk={selectedReport.originalClassification} size="sm" />
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Submitter:</span>
                <span className="text-text-primary">{selectedReport.submittedBy}</span>
              </div>
            </div>

            <div>
              <label className="font-semibold text-text-primary block mb-1">User's Stated Business Justification:</label>
              <div className="p-3 rounded-lg bg-surface-raised border border-border-subtle text-text-secondary leading-relaxed">
                "{selectedReport.userExplanation}"
              </div>
            </div>

            {selectedReport.status !== 'pending' ? (
              <div className="p-3 rounded-lg bg-surface border border-border-glass space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-text-primary">
                  <CheckCircle size={14} className="text-risk-low" /> Decision Recorded by {selectedReport.reviewedBy}
                </div>
                <p className="text-text-muted">Reviewed on: {formatDate(selectedReport.reviewedAt || '')}</p>
                <p className="text-text-secondary mt-1">Notes: {selectedReport.analystDecisionNotes}</p>
              </div>
            ) : (
              <div className="space-y-3 pt-2 border-t border-border-glass">
                <Textarea
                  label="Analyst Verification Notes & Exception Justification"
                  placeholder="Record verification with engineering, certificate match, or allowlist reasoning..."
                  value={analystDecisionNotes}
                  onChange={(e) => setAnalystDecisionNotes(e.target.value)}
                  rows={3}
                />

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="danger" size="sm" onClick={() => handleDecision('rejected')} leftIcon={<XCircle size={14} />}>
                    Reject Appeal (Confirm Threat)
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => handleDecision('approved')} leftIcon={<CheckCircle size={14} />}>
                    Approve (Allowlist Exception)
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}

