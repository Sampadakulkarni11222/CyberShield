'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Eye, EyeOff, UserPlus, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { ThemeToggle } from '@/lib/theme';
import { CyberBackground } from '@/components/ui/CyberBackground';

const PWD_RULES = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'Contains uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Contains lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Contains number', test: (p: string) => /\d/.test(p) },
];

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { register } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Full name is required.';
    if (!form.email.trim()) e.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (!form.password) e.password = 'Password is required.';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters.';
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    const result = await register(form.name, form.email, form.password);
    setLoading(false);
    if (result.success) {
      toast('success', 'Account created', 'Welcome to CyberShield!');
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen w-full bg-background relative flex items-center justify-center p-4 sm:p-8">
      <CyberBackground variant="subtle" showGrid={true} />
      <div className="fixed top-4 right-4 z-30">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-lg relative z-10">
        <Link href="/" className="flex items-center gap-2.5 justify-center mb-8">
          <div className="size-9 rounded-xl bg-primary/15 flex items-center justify-center">
            <Shield size={18} className="text-primary" />
          </div>
          <span className="text-xl font-bold text-text-primary">CyberShield</span>
        </Link>

        <div className="bg-surface rounded-2xl border border-border-glass p-7 shadow-glass">
          <h1 className="text-xl font-bold text-text-primary mb-1">Create an account</h1>
          <p className="text-sm text-text-secondary mb-6">All new accounts receive the <strong className="text-text-primary">User</strong> role.</p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input label="Full Name" placeholder="Alex Rivera" value={form.name} onChange={set('name')} error={errors.name} required />
            <Input label="Email Address" type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} required autoComplete="email" />
            <Input
              label="Password"
              type={showPwd ? 'text' : 'password'}
              placeholder="Create a strong password"
              value={form.password}
              onChange={set('password')}
              error={errors.password}
              required
              rightElement={
                <button type="button" onClick={() => setShowPwd((v) => !v)} className="text-text-muted hover:text-text-secondary" aria-label="Toggle password">
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              }
            />

            {/* Password requirements */}
            {form.password && (
              <div className="grid grid-cols-2 gap-1.5">
                {PWD_RULES.map((rule) => {
                  const ok = rule.test(form.password);
                  return (
                    <div key={rule.label} className="flex items-center gap-1.5 text-xs">
                      {ok ? <CheckCircle size={11} className="text-risk-low" /> : <XCircle size={11} className="text-text-muted" />}
                      <span className={ok ? 'text-risk-low' : 'text-text-muted'}>{rule.label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <Input label="Confirm Password" type="password" placeholder="Repeat your password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} required autoComplete="new-password" />

            <Button type="submit" className="w-full" loading={loading} leftIcon={<UserPlus size={15} />}>
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-text-muted mt-5">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-primary hover:text-primary-hover font-medium transition-colors">Sign in</Link>
          </p>

          <p className="text-[11px] text-text-muted text-center mt-3">
            This is a demonstration platform. No real credentials are stored or transmitted.
          </p>
        </div>
      </div>
    </div>
  );
}

