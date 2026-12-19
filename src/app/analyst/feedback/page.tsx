'use client';

import React, { useState } from 'react';
import { BookOpen, Star, CheckCircle, MessageSquare, Filter, User } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { FeedbackItem } from '@/types';

export default function AnalystFeedbackPage() {
  const { feedback: feedbackList } = useAppState();
  const dispatch = useAppDispatch();
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);
  const toast = useToast();

  const handleUpdateStatus = (id: string, newStatus: FeedbackItem['status']) => {
    dispatch({ type: 'UPDATE_FEEDBACK', payload: { id, status: newStatus } });
    if (selectedFeedback && selectedFeedback.id === id) {
      setSelectedFeedback({ ...selectedFeedback, status: newStatus });
    }
    toast('success', 'Status Updated', `Feedback item marked as ${newStatus.replace('_', ' ')}.`);
  };

  return (
    <AppShell>
      <PageHeader
        title="User Threat Feedback & Human-in-the-Loop Oversight"
        subtitle="Review community reporting, user explanations, and scanner clarity evaluations."
      />

      <div className="mb-6">
        <DemoBanner message="Oversight Notice: Submitting user feedback aids human verification workflows. User submissions do not automatically retrain neural models without formal review." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {feedbackList.map((item) => (
          <Card
            key={item.id}
            onClick={() => setSelectedFeedback(item)}
            className="hover:border-primary/40 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-mono text-xs text-text-muted">{item.id}</span>
                <StatusBadge status={item.status} />
              </div>
              <div className="flex items-center gap-1 mb-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={12}
                    className={i < item.rating ? 'text-risk-medium fill-risk-medium' : 'text-text-muted'}
                  />
                ))}
                <span className="text-xs text-text-muted ml-1.5 capitalize font-mono">[{item.category}]</span>
              </div>
            </CardHeader>
            <CardBody className="pt-0 space-y-3">
              <p className="text-xs text-text-secondary line-clamp-3 leading-relaxed">"{item.message}"</p>
              <div className="pt-3 border-t border-border-glass text-[11px] text-text-muted flex justify-between">
                <span>{item.user}</span>
                <span>{item.date}</span>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {selectedFeedback && (
        <Dialog
          open={!!selectedFeedback}
          onClose={() => setSelectedFeedback(null)}
          title={`User Feedback Review: ${selectedFeedback.id}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-surface border border-border-glass space-y-1">
              <div className="flex justify-between">
                <span className="text-text-muted">User Email:</span>
                <span className="text-text-primary font-medium">{selectedFeedback.user}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Module Category:</span>
                <span className="capitalize text-secondary">{selectedFeedback.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Current Review State:</span>
                <StatusBadge status={selectedFeedback.status} />
              </div>
            </div>

            <div>
              <span className="font-semibold text-text-primary block mb-1">User Feedback:</span>
              <p className="p-3 rounded-lg bg-surface-raised border border-border-subtle text-text-secondary leading-relaxed">
                "{selectedFeedback.message}"
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border-glass">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUpdateStatus(selectedFeedback.id, 'reviewed')}
              >
                Mark Reviewed
              </Button>
              <Button
                size="sm"
                onClick={() => handleUpdateStatus(selectedFeedback.id, 'action_taken')}
              >
                Mark Action Taken
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}

