'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Shield, Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from '@/lib/theme';
import { CyberBackground } from '@/components/ui/CyberBackground';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not process reset request.');
        return;
      }
      setSent(true);
    } catch {
      setError('Could not dispatch reset request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background relative flex items-center justify-center p-4 sm:p-8">
      <CyberBackground variant="subtle" showGrid={true} />
      <div className="fixed top-4 right-4 z-30">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md relative z-10">
        <Link href="/" className="flex items-center gap-2.5 justify-center mb-8">
          <div className="size-9 rounded-xl bg-primary/15 flex items-center justify-center">
            <Shield size={18} className="text-primary" />
          </div>
          <span className="text-xl font-bold text-text-primary">CyberShield</span>
        </Link>

        <div className="bg-surface rounded-2xl border border-border-glass p-7 shadow-glass">
          {sent ? (
            <div className="text-center">
              <div className="size-14 rounded-full bg-risk-low/10 flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={24} className="text-risk-low" />
              </div>
              <h1 className="text-xl font-bold text-text-primary mb-2">Check your email</h1>
              <p className="text-sm text-text-secondary mb-4">
                If an account exists for <strong className="text-text-primary">{email}</strong>, a password reset link has been sent.
              </p>
              <p className="text-xs text-text-muted mb-6">
                If an active account matches, a single-use reset link valid for 30 minutes has been sent via configured email delivery.
              </p>
              <Link href="/auth/login">
                <Button variant="outline" className="w-full" leftIcon={<ArrowLeft size={15} />}>Back to Sign In</Button>
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-bold text-text-primary mb-1">Reset your password</h1>
              <p className="text-sm text-text-secondary mb-6">Enter your email and we&apos;ll send a reset link.</p>
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={error}
                  leftIcon={<Mail size={14} />}
                  required
                />
                <Button type="submit" className="w-full" loading={loading}>
                  Send Reset Link
                </Button>
              </form>
              <p className="text-center text-sm text-text-muted mt-5">
                <Link href="/auth/login" className="text-primary hover:text-primary-hover font-medium transition-colors flex items-center gap-1 justify-center">
                  <ArrowLeft size={13} /> Back to Sign In
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

