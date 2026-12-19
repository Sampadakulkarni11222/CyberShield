'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Shield, Globe, AlertTriangle, ArrowLeft, ExternalLink,
  Lock, CheckCircle, ShieldAlert, ShieldX, EyeOff, RotateCcw
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { RiskBadge, StatusBadge } from '@/components/ui/Badge';
import { useAppState, useRefreshAppState } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';

export default function BrowserProtectionPage() {
  const { browserEvents } = useAppState();
  const refreshState = useRefreshAppState();
  const toast = useToast();

  const [popupUrl, setPopupUrl] = useState('https://secure-login.paypal-verification-auth88.com/update-billing');
  const [popupState, setPopupState] = useState<'idle' | 'scanned'>('scanned');
  const [scanningPopup, setScanningPopup] = useState(false);

  const handlePopupScan = async () => {
    setScanningPopup(true);
    try {
      const res = await fetch('/api/browser-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: popupUrl, actionTaken: 'warned' }),
      });
      if (res.ok) {
        await refreshState();
        setPopupState('scanned');
        toast('info', 'Extension Scan Logged', 'Evaluated tab destination via backend and logged intercept event.');
      } else {
        const data = await res.json();
        toast('error', 'Scan Failed', data.error || 'Enter a valid http/https URL.');
      }
    } catch {
      toast('error', 'Network Error', 'Failed to reach browser protection telemetry API.');
    } finally {
      setScanningPopup(false);
    }
  };

  const handleActionEvent = async (actionTaken: 'returned_to_safety' | 'bypassed') => {
    try {
      await fetch('/api/browser-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: popupUrl, actionTaken }),
      });
      await refreshState();
    } catch {
      /* ignore */
    }
    if (actionTaken === 'returned_to_safety') {
      toast('success', 'Returned to Safety', 'Safe navigation event committed to telemetry.');
    } else {
      toast('warning', 'Override Logged', 'Unsafe bypass event recorded in database audit log.');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="CyberShield Browser Extension Prototype"
        subtitle="Frontend preview of the proposed Chromium & Firefox client extension, pre-navigation interstitial warnings, and privacy guardrails."
      />

      <div className="mb-6">
        <DemoBanner message="Prototype Demonstration: This is a frontend user interface prototype representing the proposed extension. Browser navigation is NOT intercepted or blocked natively." />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* Left: Compact Browser Extension Popup (4 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="w-full max-w-[360px] rounded-2xl border border-border-glass bg-surface shadow-2xl overflow-hidden">
            {/* Extension Header */}
            <div className="bg-surface-raised px-4 py-3 border-b border-border-glass flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-6 rounded-md bg-primary/15 flex items-center justify-center">
                  <Shield size={14} className="text-primary" />
                </div>
                <span className="text-xs font-bold text-text-primary">CyberShield Guard</span>
              </div>
              <span className="text-[10px] bg-primary/10 text-primary font-mono px-1.5 py-0.5 rounded border border-primary/20">
                v1.4.2 PROTOTYPE
              </span>
            </div>

            {/* Extension Body */}
            <div className="p-4 space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-mono text-text-muted">Active Tab Destination</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={popupUrl}
                    onChange={(e) => setPopupUrl(e.target.value)}
                    className="flex-1 min-w-0 bg-surface-raised border border-border-glass rounded text-xs font-mono px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-primary/40"
                  />
                  <Button size="sm" onClick={handlePopupScan} loading={scanningPopup} className="text-xs h-7 px-2.5">
                    Scan
                  </Button>
                </div>
              </div>

              {/* Scanned Result Inside Popup */}
              {popupState === 'scanned' && (
                <div className="rounded-xl border border-risk-high/30 bg-risk-high/10 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <RiskBadge risk="high" size="sm" />
                    <span className="text-xs font-mono font-bold text-risk-high">94/100 THREAT</span>
                  </div>

                  <h4 className="text-xs font-bold text-text-primary leading-snug">
                    Deceptive Financial Brand Impersonation (PayPal)
                  </h4>

                  <ul className="space-y-1 text-[11px] text-text-secondary">
                    <li className="flex items-center gap-1.5">
                      <div className="size-1 rounded-full bg-risk-high" /> Domain age: under 48 hours
                    </li>
                    <li className="flex items-center gap-1.5">
                      <div className="size-1 rounded-full bg-risk-high" /> Hidden credential exfil form
                    </li>
                  </ul>

                  <div className="pt-2 border-t border-risk-high/20 flex gap-2">
                    <Link href="/browser-protection/warning" className="flex-1">
                      <Button variant="danger" size="sm" className="w-full text-xs h-7">
                        Preview Warning Page
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              {/* Privacy summary */}
              <div className="p-2.5 rounded-lg bg-surface-raised text-[10px] text-text-muted space-y-1 border border-border-glass">
                <div className="flex items-center gap-1 text-text-secondary font-semibold">
                  <EyeOff size={11} className="text-primary" /> Privacy First Architecture
                </div>
                <p>Telemetry only queries hash-prefixes of domains. Browsing history is never stored or tracked.</p>
              </div>
            </div>
          </div>
          <span className="text-[11px] text-text-muted mt-2">Simulated 360px Browser Action Popup</span>
        </div>

        {/* Right: Full Interstitial Pre-Navigation Warning Simulation (7 cols) */}
        <div className="lg:col-span-7">
          <Card className="h-full border-risk-high/40 bg-surface">
            <CardHeader className="bg-risk-high/10 border-b border-risk-high/20">
              <div className="flex items-center gap-2">
                <ShieldAlert size={18} className="text-risk-high" />
                <h3 className="text-sm font-bold text-text-primary">Pre-Navigation Warning Page Prototype</h3>
              </div>
            </CardHeader>
            <CardBody className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-risk-high/15 border border-risk-high/40 text-center space-y-3">
                <ShieldX size={36} className="text-risk-high mx-auto" />
                <h2 className="text-base sm:text-lg font-bold text-text-primary">
                  CyberShield Blocked This Dangerous Destination
                </h2>
                <p className="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
                  The website at <strong className="font-mono text-text-primary break-all">secure-login.paypal-verification-auth88.com</strong> has been identified as a credential phishing portal designed to steal banking credentials.
                </p>

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleActionEvent('returned_to_safety')}
                    leftIcon={<ArrowLeft size={14} />}
                  >
                    Return to Safety (Recommended)
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleActionEvent('bypassed')}
                    className="text-text-muted hover:text-risk-high"
                  >
                    Ignore & Continue (Unsafe Demo)
                  </Button>
                </div>
              </div>

              <div className="text-xs space-y-2 pt-2">
                <h4 className="font-semibold text-text-primary">Why was this page blocked?</h4>
                <ul className="space-y-1.5 text-text-secondary list-disc pl-4 leading-relaxed">
                  <li><strong>Typosquatting & Brand Spoofing:</strong> Uses PayPal brand marks on an unauthorized second-level domain.</li>
                  <li><strong>Hostile ASN Hosting:</strong> Routed through bulletproof ASN 49505 with active botnet associations.</li>
                  <li><strong>Credential Harvesting:</strong> Contains hidden forms actively exfiltrating inputs to unverified third-party endpoints.</li>
                </ul>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Extension Protection Event History */}
      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-text-primary">Simulated Browser Intercept Telemetry</h3>
          <p className="text-xs text-text-muted">Demonstration events showing how malicious navigation triggers client containment</p>
        </CardHeader>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Flagged Destination</th>
                  <th className="py-3 px-4 font-medium">Domain Host</th>
                  <th className="py-3 px-4 font-medium">Risk Verdict</th>
                  <th className="py-3 px-4 font-medium">Heuristic Reason</th>
                  <th className="py-3 px-4 font-medium">Action Taken</th>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {browserEvents.map((evt) => (
                  <tr key={evt.id} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 font-mono max-w-xs truncate text-text-primary" title={evt.url}>
                      {evt.url}
                    </td>
                    <td className="py-3 px-4 text-text-secondary font-mono">{evt.domain}</td>
                    <td className="py-3 px-4">
                      <RiskBadge risk={evt.riskLevel} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-text-muted max-w-xs truncate">{evt.reason}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={evt.actionTaken} />
                    </td>
                    <td className="py-3 px-4 text-text-muted">{formatDate(evt.timestamp)}</td>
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

