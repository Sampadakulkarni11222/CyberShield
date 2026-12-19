'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, User, Shield, CheckCircle, Key, Lock, Calendar } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';
import { UserRole } from '@/types';

export default function AdminUserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { users } = useAppState();
  const dispatch = useAppDispatch();
  const toast = useToast();

  const user = users.find((u) => u.id.toLowerCase() === id?.toLowerCase());

  if (!user) {
    return (
      <AppShell>
        <div className="py-12 text-center space-y-4">
          <h2 className="text-lg font-bold text-text-primary">User Account Not Found</h2>
          <p className="text-xs text-text-muted">No account with ID {id} was found in local demonstration storage.</p>
          <Link href="/admin/users">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft size={14} />}>
              Return to User Directory
            </Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const handleRoleChange = (newRole: UserRole) => {
    dispatch({
      type: 'UPDATE_USER',
      payload: { id: user.id, role: newRole },
    });
    toast('success', 'Role Updated', `Assigned ${newRole.toUpperCase()} permissions.`);
  };

  const handleToggleStatus = () => {
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    dispatch({
      type: 'UPDATE_USER',
      payload: { id: user.id, status: newStatus },
    });
    toast('info', 'Status Updated', `Account status changed to ${newStatus}.`);
  };

  return (
    <AppShell>
      <div className="mb-4">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} />
          <span>Back to User Directory</span>
        </Link>
      </div>

      <PageHeader
        title={`User Account: ${user.name}`}
        subtitle={`Directory Identifier: ${user.id} · ${user.email}`}
        actions={
          <Button
            variant={user.status === 'active' ? 'danger' : 'primary'}
            size="sm"
            onClick={handleToggleStatus}
          >
            {user.status === 'active' ? 'Suspend Account' : 'Reactivate Account'}
          </Button>
        }
      />

      <div className="mb-6">
        <DemoBanner message="User Administration: Role modifications update the local session state immediately." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 text-center space-y-4">
          <div className="size-20 rounded-full bg-primary/15 border border-primary/30 text-primary font-bold text-2xl flex items-center justify-center mx-auto">
            {user.name.charAt(0)}
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary">{user.name}</h3>
            <p className="text-xs text-text-muted">{user.email}</p>
          </div>
          <div className="flex justify-center gap-2">
            <StatusBadge status={user.status} />
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium capitalize">
              {user.role}
            </span>
          </div>

          <div className="pt-4 border-t border-border-glass text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-text-muted">Department:</span>
              <span className="text-text-primary">{user.department || 'General'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Total Inspections:</span>
              <span className="font-mono text-text-primary">{user.scansCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Two-Factor Auth:</span>
              <span className="text-risk-low flex items-center gap-1">
                <CheckCircle size={12} /> {user.twoFactorEnabled ? 'Active' : 'Disabled'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Enrollment Date:</span>
              <span className="text-text-secondary">{formatDate(user.createdAt)}</span>
            </div>
          </div>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <h3 className="text-sm font-semibold text-text-primary">Role Privileges & Authorization Matrix</h3>
            <p className="text-xs text-text-muted">Change user tier to grant analyst or administrative access</p>
          </CardHeader>
          <CardBody className="p-6 space-y-6 text-xs">
            <div>
              <span className="font-semibold text-text-primary block mb-2">Select User Authorization Role:</span>
              <div className="grid grid-cols-3 gap-3">
                {(['user', 'analyst', 'admin'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleChange(r)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      user.role === r
                        ? 'border-primary bg-primary/10 text-primary font-bold'
                        : 'border-border-glass bg-surface hover:bg-surface-raised text-text-muted'
                    }`}
                  >
                    <span className="capitalize block text-sm font-semibold mb-1">{r}</span>
                    <span className="text-[11px] font-normal leading-tight block">
                      {r === 'user' && 'Personal content scanning & history'}
                      {r === 'analyst' && 'Dossier triage, threat intel, cases'}
                      {r === 'admin' && 'Full user & rule administration'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-border-glass flex items-center justify-between">
              <span className="text-text-muted">Need to trigger a password reset for this user?</span>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/reset-password`, { method: 'POST' });
                  const data = await res.json();
                  if (res.ok) toast('success', 'Password Reset Processed', data.message || `Credentials reset for ${user.email}`);
                  else toast('error', 'Reset Failed', data.error || 'Failed to reset password.');
                }}
                leftIcon={<Key size={14} />}
              >
                Send Password Reset Ticket
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}

