'use client';

import React, { useState, useEffect } from 'react';
import { Settings, Save, RotateCcw, Shield, CheckCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { useAppState, useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';

export default function ScannerSettingsPage() {
  const { scannerSettings } = useAppState();
  const refreshState = useRefreshAppState();
  const toast = useToast();

  const [settings, setSettings] = useState(scannerSettings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSettings(scannerSettings);
  }, [scannerSettings]);

  const [showResetDialog, setShowResetDialog] = useState(false);

  const handleChange = (key: keyof typeof settings, val: string) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/scanner-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const data = await res.json();
        toast('error', 'Save Failed', data.error || 'Could not persist policy settings.');
      } else {
        await refreshState();
        toast('success', 'Settings Persisted', 'Scanner policy thresholds updated in backend database.');
      }
    } catch {
      toast('error', 'Network Error', 'Failed to reach settings API.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetConfirm = async () => {
    setShowResetDialog(false);
    try {
      const res = await fetch('/api/admin/scanner-settings', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.settings) {
        setSettings(data.settings);
        await refreshState();
        toast('info', 'Defaults Restored', 'Reverted scanner policy values to default specifications.');
      }
    } catch {
      toast('error', 'Reset Failed', 'Could not reset scanner policy.');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Scanner Engine Configuration & Thresholds"
        subtitle="Manage upload size quotas, rate limiting, risk classification thresholds, and retention policies."
      />

      <div className="mb-6">
        <DemoBanner message="Policy Engine: Changes take effect within the current client demonstration session and control validator bounds." />
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* File Upload Quotas */}
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-text-primary">File Ingestion Quotas</h3>
              <p className="text-xs text-text-muted">Boundaries for uploaded files and archives</p>
            </CardHeader>
            <CardBody className="space-y-4">
              <Input
                label="Maximum File Size Allowed (MB)"
                type="number"
                value={settings.maxFileSizeMb}
                onChange={(e) => handleChange('maxFileSizeMb', e.target.value)}
                hint="Default: 50 MB for client-side heuristic inspection"
                required
              />

              <Input
                label="Allowed File Extensions (Comma-separated)"
                value={settings.supportedExtensions}
                onChange={(e) => handleChange('supportedExtensions', e.target.value)}
                hint="File extensions permitted in the file scanner"
                required
              />

              <Input
                label="Per-Scan Sandbox Timeout (Seconds)"
                type="number"
                value={settings.scanTimeoutSec}
                onChange={(e) => handleChange('scanTimeoutSec', e.target.value)}
                hint="Maximum wait before labeling result inconclusive"
                required
              />
            </CardBody>
          </Card>

          {/* Rate Limits & Quotas */}
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-text-primary">Throttling & Rate Controls</h3>
              <p className="text-xs text-text-muted">Anti-abuse limits for unauthenticated and standard users</p>
            </CardHeader>
            <CardBody className="space-y-4">
              <Input
                label="Guest URL Scan Limit (Per Hour)"
                type="number"
                value={settings.guestScanLimitPerHour}
                onChange={(e) => handleChange('guestScanLimitPerHour', e.target.value)}
                hint="Allowed guest submissions before requiring account creation"
                required
              />

              <Input
                label="API Gateway Rate Limit (Requests / Min)"
                type="number"
                value={settings.urlRateLimitPerMin}
                onChange={(e) => handleChange('urlRateLimitPerMin', e.target.value)}
                hint="Burst limit per individual IP address"
                required
              />

              <Input
                label="Demonstration History Retention (Days)"
                type="number"
                value={settings.historyRetentionDays}
                onChange={(e) => handleChange('historyRetentionDays', e.target.value)}
                hint="Auto-prune threshold for aged scan records"
                required
              />
            </CardBody>
          </Card>

          {/* Classification Thresholds */}
          <Card className="md:col-span-2">
            <CardHeader>
              <h3 className="text-sm font-semibold text-text-primary">Risk Score Classification Thresholds</h3>
              <p className="text-xs text-text-muted">Numeric score boundaries mapping heuristic indicators to risk levels (0-100 scale)</p>
            </CardHeader>
            <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="High-Risk Cutoff Score (≥ High Risk)"
                type="number"
                value={settings.highRiskThreshold}
                onChange={(e) => handleChange('highRiskThreshold', e.target.value)}
                hint="Scores at or above this threshold trigger Critical warnings and block recommendations"
                required
              />

              <Input
                label="Medium-Risk Cutoff Score (≥ Suspicious)"
                type="number"
                value={settings.mediumRiskThreshold}
                onChange={(e) => handleChange('mediumRiskThreshold', e.target.value)}
                hint="Scores between medium and high are classified as Medium Risk"
                required
              />
            </CardBody>
          </Card>
        </div>

        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowResetDialog(true)}
            leftIcon={<RotateCcw size={14} />}
          >
            Reset to Standard Defaults
          </Button>

          <Button type="submit" size="sm" loading={saving} leftIcon={<Save size={14} />}>
            Save Scanner Policy
          </Button>
        </div>
      </form>

      {showResetDialog && (
        <ConfirmDialog
          open={showResetDialog}
          onClose={() => setShowResetDialog(false)}
          onConfirm={handleResetConfirm}
          title="Reset Scanner Policies"
          description="Are you sure you want to revert all scanner configuration thresholds to system default presets?"
          confirmLabel="Reset Defaults"
        />
      )}
    </AppShell>
  );
}

