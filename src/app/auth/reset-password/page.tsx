'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Shield, Lock, ArrowLeft, CheckCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from '@/lib/theme';
import { CyberBackground } from '@/components/ui/CyberBackground';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!token) {
      setError('Missing password reset token. Please use the link from your email.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to reset password.');
        return;
      }
      setDone(true);
      setTimeout(() => router.push('/auth/login'), 2200);
    } catch {
      setError('Network error while resetting password.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="text-center">
        <div className="size-14 rounded-full bg-risk-low/10 flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={24} className="text-risk-low" />
        </div>
        <h1 className="text-xl font-bold text-text-primary mb-2">Password updated</h1>
        <p className="text-sm text-text-secondary mb-6">
          Your password has been securely updated and the reset link has been invalidated. Redirecting to sign in...
        </p>
        <Link href="/auth/login">
          <Button className="w-full" leftIcon={<ArrowLeft size={15} />}>
            Go to Sign In
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-xl font-bold text-text-primary mb-1">Set a new password</h1>
      <p className="text-sm text-text-secondary mb-6">
        Enter a strong new password (at least 8 characters) for your CyberShield account.
      </p>

      {!token && (
        <div className="mb-4 p-3 rounded-lg bg-risk-high/10 border border-risk-high/30 text-xs text-risk-high flex items-center gap-2">
          <AlertTriangle size={14} className="shrink-0" />
          <span>No reset token found in URL. Request a fresh link from Forgot Password.</span>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-risk-high/10 border border-risk-high/30 text-xs text-risk-high">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="New Password"
          type="password"
          placeholder="Minimum 8 characters"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          leftIcon={<Lock size={14} />}
          required
        />
        <Input
          label="Confirm New Password"
          type="password"
          placeholder="Re-enter new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          leftIcon={<Lock size={14} />}
          required
        />
        <Button type="submit" className="w-full" loading={loading} disabled={!token}>
          Update Password
        </Button>
      </form>

      <p className="text-center text-sm text-text-muted mt-5">
        <Link
          href="/auth/login"
          className="text-primary hover:text-primary-hover font-medium transition-colors flex items-center gap-1 justify-center"
        >
          <ArrowLeft size={14} /> Back to Sign In
        </Link>
      </p>
    </>
  );
}

export default function ResetPasswordPage() {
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
          <Suspense fallback={<p className="text-sm text-text-muted text-center">Loading...</p>}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
