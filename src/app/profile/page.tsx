'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  User, Lock, Shield, Eye, EyeOff, Key, Smartphone, LogOut,
  CheckCircle, AlertTriangle, HelpCircle, Bell, Globe, Mail,
  FileText, MessageSquare, ExternalLink, Lightbulb, Check, Star, Send
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';

export default function ProfilePage() {
  const { user, logout, refreshUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || 'Alex Rivera');
  const [department, setDepartment] = useState(user?.department || 'Marketing & Communications');
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Friendly protection preferences persisted in PostgreSQL
  const [emailAlerts, setEmailAlerts] = useState(user?.preferences?.emailAlerts ?? true);
  const [autoWarnHighRisk, setAutoWarnHighRisk] = useState(user?.preferences?.autoWarnHighRisk ?? true);
  const [plainEnglishMode, setPlainEnglishMode] = useState(user?.preferences?.plainEnglishMode ?? true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Feedback form state
  const [fbCategory, setFbCategory] = useState('url');
  const [fbRating, setFbRating] = useState(5);
  const [fbMessage, setFbMessage] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      if (user.department) setDepartment(user.department);
      if (user.preferences) {
        setEmailAlerts(user.preferences.emailAlerts);
        setAutoWarnHighRisk(user.preferences.autoWarnHighRisk);
        setPlainEnglishMode(user.preferences.plainEnglishMode);
      }
    }
  }, [user]);

  const handleTogglePreference = async (
    key: 'plainEnglishMode' | 'autoWarnHighRisk' | 'emailAlerts',
    nextValue: boolean
  ) => {
    const nextPrefs = {
      plainEnglishMode,
      autoWarnHighRisk,
      emailAlerts,
      [key]: nextValue,
    };
    setPlainEnglishMode(nextPrefs.plainEnglishMode);
    setAutoWarnHighRisk(nextPrefs.autoWarnHighRisk);
    setEmailAlerts(nextPrefs.emailAlerts);
    setSavingPrefs(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: nextPrefs }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast('error', 'Preference Save Failed', err.error || 'Could not save preferences.');
        return;
      }
      await refreshUser();
      toast('success', 'Preference Saved', 'Your preference has been persisted in PostgreSQL.');
    } catch {
      toast('error', 'Network Error', 'Could not reach server to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbMessage.trim()) {
      toast('error', 'Feedback Required', 'Please write a brief note before submitting.');
      return;
    }
    setSubmittingFeedback(true);
    try {
      const res = await fetch('/api/analyst/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: fbCategory,
          rating: fbRating,
          message: fbMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast('error', 'Submission Failed', data.error || 'Could not submit feedback.');
        return;
      }
      setFbMessage('');
      setFeedbackSent(true);
      toast('success', 'Thank You!', 'Your feedback has been sent to the Security Operations team.');
    } catch {
      toast('error', 'Network Error', 'Failed to send feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, department }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast('error', 'Update Failed', err.error || 'Could not update profile.');
        return;
      }
      await refreshUser();
      setIsEditingProfile(false);
      toast('success', 'Profile Updated', 'Your profile details have been saved to the database.');
    } catch {
      toast('error', 'Network Error', 'Failed to reach backend server.');
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('Your new password should be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match. Please re-enter.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.error || 'Could not update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast('success', 'Password Updated', 'Your password hash has been updated securely.');
    } catch {
      setPasswordError('Network error while updating password.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const safetyTips = [
    {
      title: 'How to spot a fake website address',
      description: 'Scammers create links that look almost real (like "paypa1.com" or "amaz0n-delivery.info"). CyberShield checks the hidden registration data to warn you before you open it.',
      icon: Globe,
    },
    {
      title: 'Spotting fake emergency emails',
      description: 'If an email urges you to secretly send money, buy gift cards, or change bank routing numbers immediately, it is almost certainly a scam. Real companies never ask for this.',
      icon: Mail,
    },
    {
      title: 'Why files with double extensions are dangerous',
      description: 'Files named like "Statement.pdf.exe" look like a PDF document, but the ".exe" at the end means it is a computer program that could harm your device. CyberShield tests files safely without opening them.',
      icon: FileText,
    },
    {
      title: 'WhatsApp free prize & gift card chains',
      description: 'Messages saying "Forward this to 5 groups to win a free $500 coupon or phone data" are designed to harvest your phone number or install unwanted software.',
      icon: MessageSquare,
    },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Your Profile & Security Hub"
        subtitle="Manage your personal account, review your safety protection score, and access everyday cybersecurity guidance."
      />

      <div className="mb-6">
        <DemoBanner message="Personal Demonstration Profile: All settings and security checks operate locally on your device in demonstration mode. No personal information is sent to third parties." />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Left Column: Profile Card & Protection Level */}
        <div className="space-y-6">
          {/* Main User Identity Card */}
          <div className="cyber-card p-6 text-center">
            <div className="size-20 rounded-2xl bg-primary/10 border border-primary/30 text-primary font-black text-2xl flex items-center justify-center mx-auto mb-4 animate-glow-pulse">
              {name.charAt(0)}
            </div>
            <h3 className="text-lg font-bold text-text-primary">{name}</h3>
            <p className="text-xs text-text-muted mt-0.5 font-mono">{user?.email || 'user@cybershield.demo'}</p>

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <span className="text-xs px-3 py-1 rounded-full bg-primary/15 text-primary border border-primary/25 font-bold capitalize font-mono">
                {user?.role || 'User'}
              </span>
              <span className="text-xs px-3 py-1 rounded-full bg-surface-raised text-text-secondary border border-border-glass">
                {department}
              </span>
            </div>

            {/* Quick Status List in Simple Language */}
            <div className="mt-6 pt-6 border-t border-border-glass text-left space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Account Status:</span>
                <span className="text-risk-low font-bold flex items-center gap-1.5 font-mono">
                  <CheckCircle size={13} /> Active & Protected
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Pre-Open Shield:</span>
                <span className="text-primary font-bold font-mono">Enabled</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Safety Mode:</span>
                <span className="text-text-secondary font-mono">Simple & Clear</span>
              </div>
            </div>
          </div>

          {/* Simple Protection Meter for Non-Tech Users */}
          <div className="cyber-card p-5 border-border-cyber">
            <div className="flex items-center gap-2 mb-3">
              <Shield size={18} className="text-primary" />
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-text-primary">
                Your Safety Level
              </h4>
            </div>

            <div className="p-3.5 rounded-xl bg-surface border border-border-glass space-y-2 mb-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-risk-low">High Protection</span>
                <span className="text-xs font-mono text-text-muted">3 of 3 active</span>
              </div>
              <div className="w-full bg-surface-raised h-2 rounded-full overflow-hidden">
                <div className="bg-risk-low h-full rounded-full w-full shadow-glow" />
              </div>
            </div>

            <ul className="space-y-2 text-xs text-text-secondary">
              <li className="flex items-start gap-2">
                <div className="size-4 rounded-full bg-risk-low/20 text-risk-low flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={10} strokeWidth={3} />
                </div>
                <span>Links are inspected safely without opening in your browser</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="size-4 rounded-full bg-risk-low/20 text-risk-low flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={10} strokeWidth={3} />
                </div>
                <span>Suspicious files are quarantined and tested without executing</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="size-4 rounded-full bg-risk-low/20 text-risk-low flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={10} strokeWidth={3} />
                </div>
                <span>Plain-English advice tells you exactly what to do next</span>
              </li>
            </ul>
          </div>

          {/* Sign Out Card */}
          <div className="cyber-card p-5">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-text-muted mb-2">
              Sign Out
            </h4>
            <p className="text-xs text-text-muted mb-4 leading-relaxed">
              Finished testing? Sign out of this demonstration session and return to the main homepage.
            </p>
            <Button
              variant="danger"
              size="sm"
              className="w-full text-xs font-bold font-mono"
              onClick={async () => {
                await logout();
                if (typeof window !== 'undefined') window.location.href = '/';
              }}
              leftIcon={<LogOut size={14} />}
            >
              Sign Out
            </Button>
          </div>
        </div>

        {/* Right Columns: Settings & Everyday Security Tips (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Easy-To-Understand Preference Switches */}
          <div className="cyber-card p-6">
            <div className="flex items-center gap-2 mb-1">
              <Lightbulb size={18} className="text-primary" />
              <h3 className="text-sm font-bold text-text-primary">Display & Notification Preferences</h3>
            </div>
            <p className="text-xs text-text-muted mb-5">
              Customize how scan results and safety warnings are presented to you
            </p>

            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-surface border border-border-glass flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-text-primary">Show Plain-English Explanations</p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Translates technical security jargon into clear, easy-to-understand explanations and next steps.
                  </p>
                </div>
                <button
                  disabled={savingPrefs}
                  onClick={() => handleTogglePreference('plainEnglishMode', !plainEnglishMode)}
                  className={`w-11 h-6 rounded-full transition-colors relative shrink-0 p-0.5 ${
                    plainEnglishMode ? 'bg-primary' : 'bg-surface-raised border border-border-glass'
                  }`}
                  aria-label="Toggle Plain English Mode"
                >
                  <div className={`size-5 rounded-full bg-background transition-transform ${
                    plainEnglishMode ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-surface border border-border-glass flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-text-primary">Automatic High-Risk Interstitial Warning</p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Displays a prominent warning banner whenever a link or file is confirmed dangerous.
                  </p>
                </div>
                <button
                  disabled={savingPrefs}
                  onClick={() => handleTogglePreference('autoWarnHighRisk', !autoWarnHighRisk)}
                  className={`w-11 h-6 rounded-full transition-colors relative shrink-0 p-0.5 ${
                    autoWarnHighRisk ? 'bg-primary' : 'bg-surface-raised border border-border-glass'
                  }`}
                  aria-label="Toggle High-Risk Warning"
                >
                  <div className={`size-5 rounded-full bg-background transition-transform ${
                    autoWarnHighRisk ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-surface border border-border-glass flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-text-primary">Scan History Notifications</p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Receive a brief alert whenever an inspection finishes and results are ready.
                  </p>
                </div>
                <button
                  disabled={savingPrefs}
                  onClick={() => handleTogglePreference('emailAlerts', !emailAlerts)}
                  className={`w-11 h-6 rounded-full transition-colors relative shrink-0 p-0.5 ${
                    emailAlerts ? 'bg-primary' : 'bg-surface-raised border border-border-glass'
                  }`}
                  aria-label="Toggle Scan Notifications"
                >
                  <div className={`size-5 rounded-full bg-background transition-transform ${
                    emailAlerts ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
            </div>
          </div>

          {/* Everyday Security Guide for Non-Tech Users */}
          <div className="cyber-card p-6">
            <div className="flex items-center gap-2 mb-1">
              <Shield size={18} className="text-secondary" />
              <h3 className="text-sm font-bold text-text-primary">Everyday Online Safety Guide</h3>
            </div>
            <p className="text-xs text-text-muted mb-5">
              Simple rules of thumb to protect yourself from internet scams, fake links, and dangerous files
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {safetyTips.map((tip) => {
                const Icon = tip.icon;
                return (
                  <div
                    key={tip.title}
                    className="p-4 rounded-xl bg-surface border border-border-glass hover:border-primary/30 transition-colors space-y-2"
                  >
                    <div className="flex items-center gap-2 text-primary">
                      <div className="p-1.5 rounded-lg bg-primary/10 border border-primary/20">
                        <Icon size={14} />
                      </div>
                      <h4 className="text-xs font-bold text-text-primary leading-tight">{tip.title}</h4>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">{tip.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Profile Identity Details Form */}
          <div className="cyber-card p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-border-glass">
              <div>
                <h3 className="text-sm font-bold text-text-primary">Personal Details</h3>
                <p className="text-xs text-text-muted mt-0.5">Your display name and organizational role</p>
              </div>
              {!isEditingProfile && (
                <Button variant="outline" size="sm" onClick={() => setIsEditingProfile(true)} className="text-xs font-mono">
                  Edit Details
                </Button>
              )}
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Your Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={!isEditingProfile}
                  required
                />
                <Input
                  label="Email Address"
                  value={user?.email || 'user@cybershield.demo'}
                  disabled
                  hint="Account email address (locked in demo)"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Team / Department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  disabled={!isEditingProfile}
                />
                <Input
                  label="Account Type"
                  value={(user?.role || 'user').toUpperCase()}
                  disabled
                  hint="Standard user protection profile"
                />
              </div>

              {isEditingProfile && (
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditingProfile(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" className="btn-glow font-mono text-xs">
                    Save Changes
                  </Button>
                </div>
              )}
            </form>
          </div>

          {/* Password Form */}
          <div className="cyber-card p-6">
            <div className="mb-4 pb-3 border-b border-border-glass">
              <h3 className="text-sm font-bold text-text-primary">Change Demo Password</h3>
              <p className="text-xs text-text-muted mt-0.5">
                Update your login password (default for demo accounts is <code className="text-primary font-mono">Demo@1234</code>)
              </p>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <Input
                label="Current Password"
                type={showCurrent ? 'text' : 'password'}
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="text-text-muted hover:text-text-primary"
                  >
                    {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="New Password"
                  type={showNew ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="text-text-muted hover:text-text-primary"
                    >
                      {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  }
                  required
                />

                <Input
                  label="Confirm New Password"
                  type={showNew ? 'text' : 'password'}
                  placeholder="Repeat new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              {passwordError && <p className="text-xs text-risk-high font-mono">{passwordError}</p>}

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-text-muted font-mono">
                  Password hashes are bcrypt-secured and stored in PostgreSQL.
                </span>
                <Button type="submit" size="sm" loading={isUpdatingPassword} leftIcon={<Key size={14} />} className="btn-glow font-mono text-xs">
                  Update Password
                </Button>
              </div>
            </form>
          </div>

          {/* Scanner Feedback Form */}
          <div className="cyber-card p-6">
            <div className="flex items-center gap-2 mb-1">
              <MessageSquare size={18} className="text-primary" />
              <h3 className="text-sm font-bold text-text-primary">Share Feedback with Security Analysts</h3>
            </div>
            <p className="text-xs text-text-muted mb-4">
              Tell us how clear the scan verdicts were or report scanner suggestions directly to our SOC team.
            </p>

            {feedbackSent && (
              <div className="mb-4 p-3 rounded-lg bg-risk-low/10 border border-risk-low/30 text-xs text-risk-low flex items-center gap-2">
                <CheckCircle size={14} />
                <span>Feedback submitted and logged for analyst review.</span>
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Scanner / Feature"
                  value={fbCategory}
                  onChange={(e) => setFbCategory(e.target.value)}
                  options={[
                    { value: 'url', label: 'URL & Link Scanner' },
                    { value: 'email', label: 'Email Phishing Analyzer' },
                    { value: 'whatsapp', label: 'WhatsApp Message Inspector' },
                    { value: 'file', label: 'File Malware Scanner' },
                    { value: 'image', label: 'QR & Image Scanner' },
                    { value: 'video', label: 'Video Inspection' },
                    { value: 'general', label: 'General Experience' },
                  ]}
                />
                <Select
                  label="Rating"
                  value={String(fbRating)}
                  onChange={(e) => setFbRating(Number(e.target.value))}
                  options={[
                    { value: '5', label: '5 / 5 — Very Helpful' },
                    { value: '4', label: '4 / 5 — Helpful' },
                    { value: '3', label: '3 / 5 — Okay' },
                    { value: '2', label: '2 / 5 — Confusing' },
                    { value: '1', label: '1 / 5 — Needs Improvement' },
                  ]}
                />
              </div>

              <Textarea
                label="Your Feedback"
                placeholder="Describe what worked well or what felt unclear..."
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                rows={3}
                required
              />

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  loading={submittingFeedback}
                  leftIcon={<Send size={14} />}
                  className="btn-glow font-mono text-xs"
                >
                  Submit Feedback
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
