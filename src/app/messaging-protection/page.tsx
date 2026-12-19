'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MessageSquare, Shield, AlertTriangle, ShieldAlert,
  Zap, BellOff, UserX, CheckCircle, ExternalLink, ArrowRight, RefreshCw, Volume2, Flag
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge, RiskBadge } from '@/components/ui/Badge';
import { useAppState, useAppDispatch } from '@/lib/store';
import { useToast } from '@/lib/toast';
import { formatDate } from '@/lib/utils';
import { MessagingAlert } from '@/types';

export default function MessagingProtectionPage() {
  const { messagingAlerts } = useAppState();
  const dispatch = useAppDispatch();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'whatsapp' | 'instagram'>('dashboard');

  const handleMitigateAlert = (alertId: string) => {
    dispatch({
      type: 'UPDATE_MESSAGING_ALERT',
      payload: { id: alertId, status: 'mitigated' },
    });
    toast('success', 'Defensive Rule Enforced', `Alert ${alertId} marked as mitigated. Notification silencing guidance confirmed.`);
  };

  const handleDismissAlert = (alertId: string) => {
    dispatch({
      type: 'UPDATE_MESSAGING_ALERT',
      payload: { id: alertId, status: 'dismissed' },
    });
    toast('info', 'Alert Dismissed', `Alert ${alertId} removed from active defensive triage.`);
  };

  const activeAlerts = messagingAlerts.filter((a) => a.status === 'active');

  return (
    <AppShell>
      <PageHeader
        title="Defensive Messaging & Spam Bombing Protection"
        subtitle="Detect unsolicited burst volumes, repeated social engineering links, and rapid message flooding on WhatsApp Web & Instagram Web."
      />

      <div className="mb-6">
        <DemoBanner message="Privacy & Defensive Guardrails: CyberShield operates defensively on user-submitted content. It does NOT automatically read private messages or block messages inside native mobile apps." />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-border-glass pb-3">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'dashboard'
              ? 'bg-primary/15 text-primary border border-primary/30'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          <Zap size={14} /> Defensive Burst Dashboard
        </button>
        <button
          onClick={() => setActiveTab('whatsapp')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'whatsapp'
              ? 'bg-primary/15 text-primary border border-primary/30'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          <MessageSquare size={14} /> WhatsApp Web Preview
        </button>
        <button
          onClick={() => setActiveTab('instagram')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'instagram'
              ? 'bg-primary/15 text-primary border border-primary/30'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          <ShieldAlert size={14} /> Instagram Web DM Preview
        </button>
      </div>

      {/* TAB 1: DEFENSIVE DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-4">
              <span className="text-[10px] font-mono uppercase text-text-muted">Active Bombing Alerts</span>
              <p className="text-2xl font-bold text-risk-high mt-1">{activeAlerts.length}</p>
              <p className="text-[11px] text-text-secondary mt-0.5">High velocity unsolicited streams</p>
            </Card>
            <Card className="p-4">
              <span className="text-[10px] font-mono uppercase text-text-muted">Mitigated Incidents</span>
              <p className="text-2xl font-bold text-risk-low mt-1">
                {messagingAlerts.filter((a) => a.status === 'mitigated').length}
              </p>
              <p className="text-[11px] text-text-secondary mt-0.5">Mute / block rules applied</p>
            </Card>
            <Card className="p-4">
              <span className="text-[10px] font-mono uppercase text-text-muted">High-Risk Phishing Lures</span>
              <p className="text-2xl font-bold text-secondary mt-1">
                {messagingAlerts.filter((a) => a.riskLevel === 'high').length}
              </p>
              <p className="text-[11px] text-text-secondary mt-0.5">Counterfeit reward URLs</p>
            </Card>
          </div>

          {/* Active Alerts Table */}
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-text-primary">Defensive Telemetry & Repeated Message Detections</h3>
              <p className="text-xs text-text-muted">Rate analysis and pattern recognition across submitted channels</p>
            </CardHeader>
            <CardBody className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                    <tr>
                      <th className="py-3 px-4 font-medium">Channel</th>
                      <th className="py-3 px-4 font-medium">Pattern Type</th>
                      <th className="py-3 px-4 font-medium">Sender Identifier</th>
                      <th className="py-3 px-4 font-medium">Message Velocity</th>
                      <th className="py-3 px-4 font-medium">Risk</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Defensive Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {messagingAlerts.map((alert) => (
                      <tr key={alert.id} className="hover:bg-surface-raised/40 transition-colors">
                        <td className="py-3 px-4 uppercase font-bold text-[11px] text-primary">
                          {alert.platform}
                        </td>
                        <td className="py-3 px-4 text-text-primary capitalize font-medium">
                          {alert.type.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-4 font-mono text-text-secondary">{alert.senderName}</td>
                        <td className="py-3 px-4 font-mono text-risk-high font-semibold">{alert.timeWindow}</td>
                        <td className="py-3 px-4">
                          <RiskBadge risk={alert.riskLevel} size="sm" />
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={alert.status} />
                        </td>
                        <td className="py-3 px-4 text-right">
                          {alert.status === 'active' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="primary"
                                className="h-7 text-xs px-2.5"
                                onClick={() => handleMitigateAlert(alert.id)}
                              >
                                Mitigate
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs px-2"
                                onClick={() => handleDismissAlert(alert.id)}
                              >
                                Dismiss
                              </Button>
                            </div>
                          ) : (
                            <span className="text-text-muted text-[11px]">Handled</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* TAB 2: WHATSAPP WEB PREVIEW */}
      {activeTab === 'whatsapp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Simulated WhatsApp Web Pane */}
          <div className="lg:col-span-7 rounded-2xl border border-border-glass bg-surface overflow-hidden shadow-glass">
            <div className="bg-surface-raised px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-glass">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-8 rounded-full bg-surface-elevated flex items-center justify-center text-xs font-bold text-text-muted shrink-0">
                  ?
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-text-primary truncate">+1 555-019-4821 (Unknown Sender)</h4>
                  <p className="text-[10px] text-text-muted">Not in your contacts · International carrier</p>
                </div>
              </div>
              <span className="text-[10px] bg-risk-high/20 text-risk-high px-2 py-0.5 rounded border border-risk-high/30 font-semibold shrink-0">
                SUSPICIOUS SENDER
              </span>
            </div>

            <div className="p-4 sm:p-6 space-y-4 min-h-[260px] sm:min-h-[300px] flex flex-col justify-end bg-background-secondary/60">
              {/* Unsafe Message Bubble */}
              <div className="max-w-md w-full bg-surface-raised rounded-2xl rounded-tl-sm p-4 text-xs text-text-primary border border-risk-high/40 shadow-lg space-y-2">
                <p className="leading-relaxed">
                  Congratulations! Claim your $500 Amazon Gift Card by verifying your phone number now:
                </p>
                <div className="p-2 rounded bg-background border border-border-glass font-mono text-[11px] text-primary truncate">
                  http://amazon-promo-giftcard-claim.vercel.app/verify
                </div>

                {/* Inline CyberShield Overlay Badge */}
                <div className="mt-3 pt-3 border-t border-border-glass flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-risk-high font-bold text-[11px]">
                    <ShieldAlert size={14} /> CyberShield: Deceptive Scam URL
                  </div>
                  <Link href="/scanner/url?q=http%3A%2F%2Famazon-promo-giftcard-claim.vercel.app%2Fverify">
                    <Button size="sm" className="h-7 text-[11px] px-2.5">
                      Inspect Link
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Defensive Action Guidance */}
          <div className="lg:col-span-5 space-y-4">
            <Card>
              <CardHeader>
                <h3 className="text-sm font-semibold text-text-primary">Defensive Mute & Report Playbook</h3>
                <p className="text-xs text-text-muted">Recommended safe handling steps for messaging scams</p>
              </CardHeader>
              <CardBody className="space-y-3 text-xs">
                <div className="p-3 rounded-lg bg-surface-raised border border-border-subtle space-y-1">
                  <span className="font-semibold text-text-primary flex items-center gap-1.5">
                    <BellOff size={14} className="text-risk-medium" /> 1. Mute Notification Flooding
                  </span>
                  <p className="text-text-muted leading-relaxed">
                    Prevent UI lag and notification denial-of-service by muting the conversation immediately.
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-surface-raised border border-border-subtle space-y-1">
                  <span className="font-semibold text-text-primary flex items-center gap-1.5">
                    <UserX size={14} className="text-risk-high" /> 2. Block Contact & Report Spam
                  </span>
                  <p className="text-text-muted leading-relaxed">
                    Tap sender profile → "Block Contact" → Check "Report to WhatsApp".
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-surface-raised border border-border-subtle space-y-1">
                  <span className="font-semibold text-text-primary flex items-center gap-1.5">
                    <CheckCircle size={14} className="text-risk-low" /> 3. Never Forward or Relay
                  </span>
                  <p className="text-text-muted leading-relaxed">
                    Scammers rely on human contacts forwarding lures to bypass carrier spam scoring filters.
                  </p>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: INSTAGRAM DM PREVIEW */}
      {activeTab === 'instagram' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-border-glass bg-surface overflow-hidden shadow-glass">
            <div className="bg-surface-raised px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-glass">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-8 rounded-full bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600 p-[1.5px] shrink-0">
                  <div className="size-full bg-surface rounded-full flex items-center justify-center text-[10px] font-bold text-text-primary">
                    E
                  </div>
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-text-primary truncate">@crypto_ambassador_fast_growth</h4>
                  <p className="text-[10px] text-text-muted">Unverified profile · Account created 3 days ago</p>
                </div>
              </div>
              <span className="text-[10px] bg-risk-high/20 text-risk-high px-2 py-0.5 rounded border border-risk-high/30 font-semibold shrink-0">
                FINANCIAL SCAM LURE
              </span>
            </div>

            <div className="p-4 sm:p-6 space-y-4 min-h-[260px] sm:min-h-[300px] flex flex-col justify-end bg-background-secondary/60">
              <div className="max-w-md w-full bg-surface-raised rounded-2xl rounded-tl-sm p-4 text-xs text-text-primary border border-risk-high/40 shadow-lg space-y-2">
                <p className="leading-relaxed">
                  Hey! Check my bio link right now for 500% weekly return on ETH arbitrage! Special VIP slots open for 30 minutes!
                </p>

                <div className="mt-3 pt-3 border-t border-border-glass flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-risk-high font-bold text-[11px]">
                    <ShieldAlert size={14} /> CyberShield: Rapid Financial Fraud Vector
                  </div>
                  <Button
                    size="sm"
                    variant="danger"
                    className="h-7 text-[11px] px-2.5"
                    onClick={() => toast('info', 'Reported', 'Simulated submission to Instagram safety review.')}
                  >
                    Report DM
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <Card>
              <CardHeader>
                <h3 className="text-sm font-semibold text-text-primary">Sender Pattern Intelligence</h3>
                <p className="text-xs text-text-muted">Heuristics identified across direct message stream</p>
              </CardHeader>
              <CardBody className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-border-glass">
                  <span className="text-text-muted">Account Age:</span>
                  <span className="font-semibold text-risk-high">3 Days Old</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border-glass">
                  <span className="text-text-muted">Follower / Following Ratio:</span>
                  <span className="font-mono text-text-secondary">4 / 2,890</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border-glass">
                  <span className="text-text-muted">Message Velocity:</span>
                  <span className="font-mono text-risk-high">18 DMs in 10 minutes</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-text-muted">Financial Fraud Probability:</span>
                  <span className="font-bold text-risk-high">96%</span>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}

