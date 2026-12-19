'use client';

import React from 'react';
import { Key, Shield, Check, X, AlertTriangle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';

interface PermissionRow {
  permission: string;
  category: string;
  user: boolean;
  analyst: boolean;
  admin: boolean;
}

const PERMISSION_MATRIX: PermissionRow[] = [
  { permission: 'Submit URL / Link Scans', category: 'Scanning', user: true, analyst: true, admin: true },
  { permission: 'Submit File, Image & Media Scans', category: 'Scanning', user: true, analyst: true, admin: true },
  { permission: 'View Personal Scan History', category: 'Scanning', user: true, analyst: true, admin: true },
  { permission: 'File False-Positive Appeals', category: 'Scanning', user: true, analyst: true, admin: true },
  
  { permission: 'Access Global Investigation Queue', category: 'SOC Operations', user: false, analyst: true, admin: true },
  { permission: 'Triage & Reclassify Incident Verdicts', category: 'SOC Operations', user: false, analyst: true, admin: true },
  { permission: 'Record Forensic Case Notes', category: 'SOC Operations', user: false, analyst: true, admin: true },
  { permission: 'Review and Approve False Positives', category: 'SOC Operations', user: false, analyst: true, admin: true },
  { permission: 'Access Threat Intel IOC Feeds', category: 'SOC Operations', user: false, analyst: true, admin: true },
  { permission: 'Manage Incident Response Cases', category: 'SOC Operations', user: false, analyst: true, admin: true },

  { permission: 'Provision & Suspend Users', category: 'Administration', user: false, analyst: false, admin: true },
  { permission: 'Assign User & Analyst Roles', category: 'Administration', user: false, analyst: false, admin: true },
  { permission: 'Configure Scanner Thresholds & Limits', category: 'Administration', user: false, analyst: false, admin: true },
  { permission: 'Deploy Heuristic Detection Rules', category: 'Administration', user: false, analyst: false, admin: true },
  { permission: 'Manage AI Models & Training Datasets', category: 'Administration', user: false, analyst: false, admin: true },
  { permission: 'View Full Administrative Audit Logs', category: 'Administration', user: false, analyst: false, admin: true },
  { permission: 'Manage System Integrations & Backups', category: 'Administration', user: false, analyst: false, admin: true },
];

export default function RolesMatrixPage() {
  return (
    <AppShell>
      <PageHeader
        title="Role-Based Access Control (RBAC) Matrix"
        subtitle="Granular capabilities and security boundary permissions across User, Analyst, and Administrator tiers."
      />

      <div className="mb-6">
        <DemoBanner message="Security Boundary Notice: Frontend role selection is provided for demonstration convenience. In production systems, cryptographic session tokens and backend middleware enforce authorization." />
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Capability / Permission</th>
                  <th className="py-3 px-4 font-medium">Domain Category</th>
                  <th className="py-3 px-4 font-medium text-center">User</th>
                  <th className="py-3 px-4 font-medium text-center">Security Analyst</th>
                  <th className="py-3 px-4 font-medium text-center">Administrator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {PERMISSION_MATRIX.map((row, idx) => (
                  <tr key={idx} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 font-medium text-text-primary">{row.permission}</td>
                    <td className="py-3 px-4 text-text-muted">{row.category}</td>
                    <td className="py-3 px-4 text-center">
                      {row.user ? (
                        <Check size={14} className="text-risk-low mx-auto" />
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {row.analyst ? (
                        <Check size={14} className="text-risk-low mx-auto" />
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {row.admin ? (
                        <Check size={14} className="text-risk-low mx-auto" />
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </AppShell>
  );
}

