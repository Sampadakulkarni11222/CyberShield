'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Eye, EyeOff, LogIn, User, ShieldAlert, Settings } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { ThemeToggle } from '@/lib/theme';
import { CyberBackground } from '@/components/ui/CyberBackground';
import { UserRole } from '@/types';

const DEMO_ROLES: { role: UserRole; label: string; description: string; icon: React.ReactNode; color: string }[] = [
  { role: 'user', label: 'User', description: 'Personal scanning, history, and protection previews.', icon: <User size={16} />, color: 'text-primary' },
  { role: 'analyst', label: 'Security Analyst', description: 'Investigations, threat intel, and case management.', icon: <ShieldAlert size={16} />, color: 'text-risk-medium' },
  { role: 'admin', label: 'Administrator', description: 'Platform management, models, users, and audit logs.', icon: <Settings size={16} />, color: 'text-secondary' },
];

const ROLE_REDIRECTS: Record<UserRole, string> = {
  user: '/dashboard',
  analyst: '/analyst/dashboard',
  admin: '/admin/dashboard',
  guest: '/',
};

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoModeEnabled, setDemoModeEnabled] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const { login, loginAsDemo } = useAuth();
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/config', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.demoModeEnabled === 'boolean') {
          setDemoModeEnabled(d.demoModeEnabled);
        }
      })
      .catch(() => {});
  }, []);

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address.';
    if (!password) e.password = 'Password is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      toast('success', 'Signed in successfully', 'Redirecting to your dashboard…');
      const role = result.user?.role ?? (email.includes('analyst') ? 'analyst' : email.includes('admin') ? 'admin' : 'user');
      router.push(ROLE_REDIRECTS[role as UserRole] ?? '/dashboard');
    } else {
      toast('error', 'Sign-in failed', result.error);
    }
  };

  const handleDemo = async (role: UserRole) => {
    setLoading(true);
    const res = await loginAsDemo(role);
    setLoading(false);
    if (res.success) {
      toast('success', `Signed in as ${role}`, 'Authenticated with live session cookie.');
      router.push(ROLE_REDIRECTS[role]);
    } else {
      toast('error', 'Sign-in failed', res.error);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background relative flex items-center justify-center p-4 sm:p-8">
      <CyberBackground variant="subtle" showGrid={true} />
      <div className="fixed top-4 right-4 z-30">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-lg relative z-10">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 justify-center mb-8">
          <div className="size-9 rounded-xl bg-primary/15 flex items-center justify-center">
            <Shield size={18} className="text-primary" />
          </div>
          <span className="text-xl font-bold text-text-primary">CyberShield</span>
        </Link>

        <div className="bg-surface rounded-2xl border border-border-glass p-7 shadow-glass">
          <h1 className="text-xl font-bold text-text-primary mb-1">Welcome back</h1>
          <p className="text-sm text-text-secondary mb-6">Sign in to your account to continue.</p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
              autoComplete="email"
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
              autoComplete="current-password"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-text-muted hover:text-text-secondary transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              }
            />

            <div className="flex justify-end">
              <Link href="/auth/forgot-password" className="text-xs text-primary hover:text-primary-hover transition-colors">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" className="w-full" loading={loading} leftIcon={<LogIn size={15} />}>
              Sign In
            </Button>
          </form>

          <p className="text-center text-sm text-text-muted mt-5">
            Don&apos;t have an account?{' '}
            <Link href="/auth/register" className="text-primary hover:text-primary-hover transition-colors font-medium">
              Create one
            </Link>
          </p>
        </div>

        {/* Demo access (only rendered in non-production when ENABLE_DEMO_MODE=true) */}
        {demoModeEnabled && (
          <div className="mt-5 bg-surface-raised rounded-2xl border border-border-glass p-5">
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-3 text-center">
              — Development Quick Demo Access —
            </p>
            <div className="space-y-2">
              {DEMO_ROLES.map((d) => (
                <button
                  key={d.role}
                  onClick={() => handleDemo(d.role)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-border-glass bg-surface hover:bg-surface-raised hover:border-primary/20 transition-all text-left group"
                >
                  <span className={`${d.color} opacity-80 group-hover:opacity-100`}>{d.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary">{d.label}</p>
                    <p className="text-xs text-text-muted truncate">{d.description}</p>
                  </div>
                  <LogIn size={14} className="text-text-muted group-hover:text-primary transition-colors shrink-0" />
                </button>
              ))}
            </div>
            <p className="text-[10px] text-text-muted text-center mt-3 leading-relaxed">
              Quick demo access is disabled automatically in production builds.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

