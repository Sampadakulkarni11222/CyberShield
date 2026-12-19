'use client';

import React from 'react';
import { User, Shield, CheckCircle, Key, LogOut } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { useAuth } from '@/lib/auth';
import { useAppState } from '@/lib/store';

export default function AdminProfilePage() {
  const { user, logout } = useAuth();
  const { users, integrations, detectionRules } = useAppState();

  return (
    <AppShell>
      <PageHeader
        title="Platform Administrator Credentials"
        subtitle="Global root administrator credentials, system governance permissions, and master audit authorities."
      />

      <div className="mb-6">
        <DemoBanner message="Administrator Clearance: Full access to user directory, detection rules, model evaluation, and immutable storage." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="text-center p-6 space-y-4">
          <div className="size-20 rounded-full bg-secondary/15 border border-secondary/30 text-secondary font-bold text-2xl flex items-center justify-center mx-auto">
            {user?.name?.[0] || 'M'}
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary">{user?.name || 'Marcus Vance'}</h3>
            <p className="text-xs text-text-muted">{user?.email || 'admin@cybershield.demo'}</p>
          </div>
          <div className="flex justify-center gap-2">
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary border border-secondary/30 font-medium">
              Global Platform Administrator
            </span>
          </div>

          <div className="pt-4 border-t border-border-glass text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-text-muted">Total Accounts:</span>
              <span className="font-semibold text-text-primary">{users.length} enrolled</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Active Connectors:</span>
              <span className="font-semibold text-text-primary">{integrations.length} services</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Enforced MFA:</span>
              <span className="text-risk-low flex items-center gap-1">
                <CheckCircle size={12} /> Root Security Key (FIDO2)
              </span>
            </div>
          </div>

          <Button
            variant="danger"
            size="sm"
            className="w-full mt-4"
            onClick={async () => {
              await logout();
              if (typeof window !== 'undefined') window.location.href = '/';
            }}
            leftIcon={<LogOut size={14} />}
          >
            Sign Out
          </Button>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <h3 className="text-sm font-semibold text-text-primary">Master Governance Privileges</h3>
            <p className="text-xs text-text-muted">Operational capabilities under root administrative scope</p>
          </CardHeader>
          <CardBody className="p-6 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { title: 'RBAC Policy & User Management', status: 'Master Access', desc: 'Can provision, elevate, suspend, or reset any user or analyst account' },
                { title: 'Heuristic Rule Pipeline Deployment', status: 'Master Access', desc: 'Can author, modify, or disable core detection algorithms and entropy bounds' },
                { title: 'Neural Model Serving Governance', status: 'Master Access', desc: 'Can inspect benchmark metrics and manage staging vs production model flags' },
                { title: 'Immutable Disaster Recovery & Snapshots', status: 'Master Access', desc: 'Full authority to trigger on-demand WORM object snapshots and vault restores' },
              ].map((perm) => (
                <div key={perm.title} className="p-3 rounded-lg bg-surface-raised border border-border-subtle space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-text-primary">{perm.title}</span>
                    <span className="text-[10px] text-risk-low bg-risk-low/10 px-1.5 py-0.5 rounded border border-risk-low/30">
                      {perm.status}
                    </span>
                  </div>
                  <p className="text-text-muted text-[11px] leading-relaxed">{perm.desc}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}

