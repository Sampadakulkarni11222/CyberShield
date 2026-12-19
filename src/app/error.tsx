'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { ShieldAlert, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('CyberShield application boundary error:', error.digest || error.message);
  }, [error]);

  return (
    <div className="min-h-screen w-full bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-surface border border-border-glass p-7 text-center shadow-glass space-y-4">
        <div className="size-12 rounded-full bg-risk-high/15 text-risk-high flex items-center justify-center mx-auto">
          <ShieldAlert size={22} />
        </div>
        <h1 className="text-lg font-bold text-text-primary">Something went wrong</h1>
        <p className="text-xs text-text-secondary leading-relaxed">
          CyberShield encountered an unexpected runtime error while rendering this view. No sensitive details were exposed.
        </p>
        {error.digest && (
          <p className="text-[11px] font-mono text-text-muted">Reference ID: {error.digest}</p>
        )}
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button size="sm" onClick={reset} leftIcon={<RefreshCw size={14} />}>
            Try Again
          </Button>
          <Link href="/">
            <Button variant="outline" size="sm" leftIcon={<Home size={14} />}>
              Go Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
