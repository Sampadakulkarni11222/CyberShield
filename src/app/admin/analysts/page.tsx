'use client';

import React, { useState } from 'react';
import { ShieldAlert, UserCheck, Search, Shield, CheckCircle, XCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { AdminUser } from '@/types';

export default function AnalystsManagementPage() {
  const { users, investigations } = useAppState();
  const dispatch = useAppDispatch();
  const toast = useToast();

  const analysts = users.filter((u) => u.role === 'analyst');
  const [analystToToggle, setAnalystToToggle] = useState<AdminUser | null>(null);

  const handleToggleStatusConfirm = () => {
    if (!analystToToggle) return;
    const newStatus = analystToToggle.status === 'active' ? 'suspended' : 'active';
    dispatch({
      type: 'UPDATE_USER',
      payload: { id: analystToToggle.id, status: newStatus },
    });
    toast('info', 'Analyst Status Updated', `${analystToToggle.name} is now ${newStatus}.`);
    setAnalystToToggle(null);
  };

  return (
    <AppShell>
      <PageHeader
        title="Security Analyst Workforce Roster"
        subtitle="Manage certified SOC analysts, investigation assignments, tier clearances, and active shifts."
      />

      <div className="mb-6">
        <DemoBanner message="Analyst Administration: Assign workload queues and modify triage capabilities in demonstration mode." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        {analysts.map((analyst) => {
          const assignedCount = investigations.filter((i) => i.assignedAnalyst.toLowerCase().includes(analyst.name.toLowerCase().split(' ')[0])).length;
          return (
            <Card key={analyst.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-full bg-risk-medium/15 border border-risk-medium/30 text-risk-medium font-bold text-sm flex items-center justify-center">
                    {analyst.name[0]}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary">{analyst.name}</h3>
                    <p className="text-[11px] text-text-muted">{analyst.email}</p>
                  </div>
                </div>
                <StatusBadge status={analyst.status} />
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-border-glass">
                  <span className="text-text-muted">Specialty / Unit:</span>
                  <span className="text-text-secondary">{analyst.department || 'SOC Operations'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border-glass">
                  <span className="text-text-muted">Active Assigned Dossiers:</span>
                  <span className="font-mono font-semibold text-primary">{assignedCount} cases</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-text-muted">2FA Enforcement:</span>
                  <span className="text-risk-low flex items-center gap-1">
                    <CheckCircle size={12} /> Hardware Token
                  </span>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => setAnalystToToggle(analyst)}
                >
                  {analyst.status === 'active' ? 'Suspend Analyst' : 'Reactivate'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {analystToToggle && (
        <ConfirmDialog
          open={!!analystToToggle}
          onClose={() => setAnalystToToggle(null)}
          onConfirm={handleToggleStatusConfirm}
          title={`${analystToToggle.status === 'active' ? 'Suspend' : 'Activate'} Analyst Account`}
          description={`Revoke SOC console access for ${analystToToggle.name}? All active investigations will remain assigned.`}
          confirmLabel={analystToToggle.status === 'active' ? 'Suspend Access' : 'Activate Access'}
        />
      )}
    </AppShell>
  );
}

