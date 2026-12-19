'use client';

import React from 'react';
import { User, Shield, CheckCircle, Key, LogOut } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { useAuth } from '@/lib/auth';
import { useAppState } from '@/lib/store';

export default function AnalystProfilePage() {
  const { user, logout } = useAuth();
  const { investigations, cases } = useAppState();

  const assignedInvestigations = investigations.filter((i) => i.assignedAnalyst.includes('Sarah') || i.assignedAnalyst.includes('Jenkins')).length;

  return (
    <AppShell>
      <PageHeader
        title="Security Analyst Credentials"
        subtitle="Analyst clearance credentials, investigation quotas, and operational security authorizations."
      />

      <div className="mb-6">
        <DemoBanner message="Analyst Workspace: Role authorization matrix is simulated for local demonstration." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="text-center p-6 space-y-4">
          <div className="size-20 rounded-full bg-secondary/15 border border-secondary/30 text-secondary font-bold text-2xl flex items-center justify-center mx-auto">
            {user?.name?.[0] || 'S'}
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary">{user?.name || 'Sarah Jenkins'}</h3>
            <p className="text-xs text-text-muted">{user?.email || 'analyst@cybershield.demo'}</p>
          </div>
          <div className="flex justify-center gap-2">
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary border border-secondary/30 font-medium">
              Security Analyst Tier 3
            </span>
          </div>

          <div className="pt-4 border-t border-border-glass text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-text-muted">Assigned Dossiers:</span>
              <span className="font-semibold text-text-primary">{assignedInvestigations}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">SOC Active Cases:</span>
              <span className="font-semibold text-text-primary">{cases.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Two-Factor Auth:</span>
              <span className="text-risk-low flex items-center gap-1">
                <CheckCircle size={12} /> Active Hardware Token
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
            <h3 className="text-sm font-semibold text-text-primary">SOC Clearance & Security Authorizations</h3>
            <p className="text-xs text-text-muted">Active capabilities permitted under analyst profile</p>
          </CardHeader>
          <CardBody className="p-6 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { title: 'Triage & Reclassify IOCs', status: 'Authorized', desc: 'Permitted to overrule heuristic verdicts to Confirmed Threat or False Positive' },
                { title: 'Quarantine Firewall Push', status: 'Authorized', desc: 'Can submit high-confidence domain blocklists to boundary firewalls' },
                { title: 'Raw Sandbox Execution Logs', status: 'Authorized', desc: 'Full access to PE import tables, API traces, and memory dumps' },
                { title: 'Incident Response Case Lead', status: 'Authorized', desc: 'Can open, escalate, and assign cross-department incident cases' },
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

