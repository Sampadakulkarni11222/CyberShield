'use client';

import React, { useState, useMemo } from 'react';
import { Users, Search, Filter, Shield, Key, Lock, CheckCircle, XCircle, MoreVertical } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Dialog, ConfirmDialog } from '@/components/ui/Dialog';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';
import { AdminUser, UserRole } from '@/types';

export default function UserManagementPage() {
  const { users } = useAppState();
  const dispatch = useAppDispatch();
  const toast = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [userToToggleStatus, setUserToToggleStatus] = useState<AdminUser | null>(null);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.department && u.department.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      const matchStatus = statusFilter === 'all' || u.status === statusFilter;

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  const handleRoleChange = (userId: string, newRole: UserRole) => {
    dispatch({
      type: 'UPDATE_USER',
      payload: { id: userId, role: newRole },
    });
    if (selectedUser && selectedUser.id === userId) {
      setSelectedUser({ ...selectedUser, role: newRole });
    }
    toast('success', 'User Role Modified', `Assigned ${newRole.toUpperCase()} permissions.`);
  };

  const handleToggleStatusConfirm = () => {
    if (!userToToggleStatus) return;
    const newStatus = userToToggleStatus.status === 'active' ? 'suspended' : 'active';
    dispatch({
      type: 'UPDATE_USER',
      payload: { id: userToToggleStatus.id, status: newStatus },
    });
    toast('info', 'Account Status Changed', `User ${userToToggleStatus.name} is now ${newStatus}.`);
    setUserToToggleStatus(null);
  };

  const handleResetPassword = async (userId: string, email: string) => {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/reset-password`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        toast('success', 'Password Reset Processed', data.message || `Reset credentials for ${email}.`);
      } else {
        toast('error', 'Reset Failed', data.error || 'Could not reset password.');
      }
    } catch {
      toast('error', 'Network Error', 'Failed to reach reset-password endpoint.');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="User & Identity Governance"
        subtitle="Provision accounts, assign administrative roles, manage multi-factor enforcement, and suspend compromised access."
      />

      <div className="mb-6">
        <DemoBanner message="User Directory: Updates modify the local session state. Changing a role elevates permissions in the navigation console immediately." />
      </div>

      {/* Filter and Search */}
      <Card className="mb-6">
        <CardBody className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search user name, email, department..."
                className="w-full rounded-lg bg-surface-raised border border-border-glass text-text-primary text-xs h-9 pl-9 pr-3 focus:outline-none focus:border-primary/50"
              />
            </div>

            <Select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Roles' },
                { value: 'user', label: 'User (Standard)' },
                { value: 'analyst', label: 'Security Analyst' },
                { value: 'admin', label: 'Administrator' },
              ]}
              className="h-9 text-xs"
            />

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Account States' },
                { value: 'active', label: 'Active' },
                { value: 'suspended', label: 'Suspended' },
                { value: 'pending', label: 'Pending Approval' },
              ]}
              className="h-9 text-xs"
            />
          </div>
        </CardBody>
      </Card>

      {/* Table */}
      <Card>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">User Profile</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Department</th>
                  <th className="py-3 px-4 font-medium">Scans</th>
                  <th className="py-3 px-4 font-medium">2FA</th>
                  <th className="py-3 px-4 font-medium">Registered</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-surface-raised/40 transition-colors cursor-pointer"
                    onClick={() => setSelectedUser(u)}
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-text-primary">{u.name}</p>
                      <p className="text-[11px] text-text-muted">{u.email}</p>
                    </td>
                    <td className="py-3 px-4 capitalize">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                        u.role === 'admin'
                          ? 'bg-secondary/15 text-secondary border-secondary/30'
                          : u.role === 'analyst'
                          ? 'bg-risk-medium/15 text-risk-medium border-risk-medium/30'
                          : 'bg-primary/10 text-primary border-primary/20'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="py-3 px-4 text-text-secondary">{u.department || '—'}</td>
                    <td className="py-3 px-4 font-mono">{u.scansCount}</td>
                    <td className="py-3 px-4">
                      {u.twoFactorEnabled ? (
                        <span className="text-risk-low flex items-center gap-1 text-[11px]">
                          <CheckCircle size={12} /> Enabled
                        </span>
                      ) : (
                        <span className="text-text-muted text-[11px]">Disabled</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-text-muted">{formatDate(u.createdAt)}</td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedUser(u)}
                          className="h-7 text-xs px-2"
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setUserToToggleStatus(u)}
                          className="h-7 text-xs px-2 text-text-muted hover:text-risk-high"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      {/* Edit User Dialog */}
      {selectedUser && (
        <Dialog
          open={!!selectedUser}
          onClose={() => setSelectedUser(null)}
          title={`Manage Account: ${selectedUser.name}`}
          className="max-w-md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-surface border border-border-glass space-y-1.5">
              <div className="flex justify-between">
                <span className="text-text-muted">Email Address:</span>
                <span className="text-text-primary font-medium">{selectedUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Account Status:</span>
                <StatusBadge status={selectedUser.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Inspections Ran:</span>
                <span className="font-mono">{selectedUser.scansCount}</span>
              </div>
            </div>

            <div>
              <label className="font-semibold text-text-primary block mb-1">Assign User Role Privileges</label>
              <div className="grid grid-cols-3 gap-2">
                {(['user', 'analyst', 'admin'] as const).map((r) => (
                  <Button
                    key={r}
                    variant={selectedUser.role === r ? 'primary' : 'outline'}
                    size="sm"
                    className="capitalize text-xs"
                    onClick={() => handleRoleChange(selectedUser.id, r)}
                  >
                    {r}
                  </Button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-border-glass flex justify-between items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleResetPassword(selectedUser.id, selectedUser.email)}
                leftIcon={<Key size={13} />}
              >
                Send Password Reset
              </Button>
              <Button size="sm" onClick={() => setSelectedUser(null)}>
                Done
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* Toggle Status Confirmation Dialog */}
      {userToToggleStatus && (
        <ConfirmDialog
          open={!!userToToggleStatus}
          onClose={() => setUserToToggleStatus(null)}
          onConfirm={handleToggleStatusConfirm}
          title={`${userToToggleStatus.status === 'active' ? 'Suspend' : 'Activate'} User Account`}
          description={`Are you sure you want to ${
            userToToggleStatus.status === 'active' ? 'suspend all access for' : 're-activate'
          } ${userToToggleStatus.name} (${userToToggleStatus.email})?`}
          confirmLabel={userToToggleStatus.status === 'active' ? 'Suspend Account' : 'Activate Account'}
        />
      )}
    </AppShell>
  );
}

