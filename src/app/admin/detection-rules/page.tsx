'use client';

import React, { useState } from 'react';
import { Bug, CheckCircle, XCircle, Search, Plus, Edit, ToggleLeft, ToggleRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';
import { DetectionRule } from '@/types';

export default function DetectionRulesPage() {
  const { detectionRules } = useAppState();
  const dispatch = useAppDispatch();
  const toast = useToast();

  const [ruleToToggle, setRuleToToggle] = useState<DetectionRule | null>(null);
  const [editingRule, setEditingRule] = useState<DetectionRule | null>(null);

  const handleToggleConfirm = () => {
    if (!ruleToToggle) return;
    const newStatus = ruleToToggle.status === 'enabled' ? 'disabled' : 'enabled';
    dispatch({
      type: 'UPDATE_RULE',
      payload: { id: ruleToToggle.id, status: newStatus, lastModified: new Date().toISOString() },
    });
    toast('info', 'Detection Rule Updated', `Rule "${ruleToToggle.name}" is now ${newStatus}.`);
    setRuleToToggle(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;

    dispatch({
      type: 'UPDATE_RULE',
      payload: {
        id: editingRule.id,
        name: editingRule.name,
        description: editingRule.description,
        severity: editingRule.severity,
        lastModified: new Date().toISOString(),
      },
    });

    toast('success', 'Rule Saved', `Updated configuration for ${editingRule.name}.`);
    setEditingRule(null);
  };

  return (
    <AppShell>
      <PageHeader
        title="Heuristic Detection Rules Engine"
        subtitle="Manage regular expressions, brand typosquatting algorithms, Shannon entropy thresholds, and quishing rules."
      />

      <div className="mb-6">
        <DemoBanner message="Heuristics Governance: Modifying or toggling detection rules updates local rule evaluation state immediately." />
      </div>

      <Card>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Rule Name & Logic</th>
                  <th className="py-3 px-4 font-medium">Domain Category</th>
                  <th className="py-3 px-4 font-medium">Severity</th>
                  <th className="py-3 px-4 font-medium">Matches (24h)</th>
                  <th className="py-3 px-4 font-medium">Author</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {detectionRules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 max-w-sm">
                      <p className="font-semibold text-text-primary">{rule.name}</p>
                      <p className="text-[11px] text-text-muted mt-0.5 line-clamp-1">{rule.description}</p>
                    </td>
                    <td className="py-3 px-4 uppercase text-[11px] font-mono text-secondary">
                      {rule.category.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={rule.severity} />
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-text-primary">
                      {rule.matchesCount24h}
                    </td>
                    <td className="py-3 px-4 text-text-muted">{rule.author}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={rule.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingRule({ ...rule })}
                          className="h-7 text-xs px-2"
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRuleToToggle(rule)}
                          className="h-7 text-xs px-2"
                        >
                          {rule.status === 'enabled' ? 'Disable' : 'Enable'}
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

      {/* Edit Rule Dialog */}
      {editingRule && (
        <Dialog
          open={!!editingRule}
          onClose={() => setEditingRule(null)}
          title={`Edit Rule: ${editingRule.id}`}
          className="max-w-md"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <Input
              label="Rule Descriptive Name"
              value={editingRule.name}
              onChange={(e) => setEditingRule({ ...editingRule, name: e.target.value })}
              required
            />

            <Textarea
              label="Rule Pattern / Operational Description"
              value={editingRule.description}
              onChange={(e) => setEditingRule({ ...editingRule, description: e.target.value })}
              rows={3}
              required
            />

            <Select
              label="Severity Trigger Level"
              value={editingRule.severity}
              onChange={(e) => setEditingRule({ ...editingRule, severity: e.target.value as any })}
              options={[
                { value: 'critical', label: 'Critical' },
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
              ]}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-border-glass">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingRule(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save Rule
              </Button>
            </div>
          </form>
        </Dialog>
      )}

      {/* Toggle Status Confirmation Dialog */}
      {ruleToToggle && (
        <ConfirmDialog
          open={!!ruleToToggle}
          onClose={() => setRuleToToggle(null)}
          onConfirm={handleToggleConfirm}
          title={`${ruleToToggle.status === 'enabled' ? 'Disable' : 'Enable'} Detection Rule`}
          description={`Are you sure you want to ${
            ruleToToggle.status === 'enabled' ? 'deactivate' : 're-enable'
          } "${ruleToToggle.name}"? This rule will immediately ${
            ruleToToggle.status === 'enabled' ? 'stop triggering' : 'commence triggering'
          } heuristic points.`}
          confirmLabel={ruleToToggle.status === 'enabled' ? 'Disable Rule' : 'Enable Rule'}
        />
      )}
    </AppShell>
  );
}

