import React from 'react';
import { cn } from '@/lib/utils';

interface LoadingProps {
  message?: string;
  className?: string;
}

export function LoadingSpinner({ message, className }: LoadingProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-12', className)}>
      <div className="size-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      {message && <p className="text-sm text-text-secondary">{message}</p>}
    </div>
  );
}

export function LoadingBar({ progress, label }: { progress: number; label?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <p className="text-xs text-text-secondary">{label}</p>}
      <div className="h-1.5 rounded-full bg-surface-raised overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-300 ease-out"
          style={{ width: `${Math.min(100, progress)}%` }}
        />
      </div>
    </div>
  );
}

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-16 text-center', className)}>
      <div className="text-text-muted/50 mb-1">{icon}</div>
      <p className="text-sm font-medium text-text-secondary">{title}</p>
      {description && <p className="text-xs text-text-muted max-w-xs">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  breadcrumb,
  actions,
}: {
  title: string;
  subtitle?: string;
  breadcrumb?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
      <div className="min-w-0 flex-1">
        {breadcrumb && <div className="mb-1">{breadcrumb}</div>}
        <h1 className="text-xl sm:text-2xl font-bold text-text-primary leading-tight break-words">{title}</h1>
        {subtitle && <p className="text-sm text-text-secondary mt-1.5 leading-relaxed">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function DemoBanner({ message }: { message?: string }) {
  return (
    <div className="rounded-xl border border-risk-medium/25 bg-risk-medium/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5">
      <span className="text-risk-medium text-xs font-bold uppercase tracking-wide shrink-0">Demo Mode</span>
      <span className="text-xs sm:text-sm text-text-secondary leading-relaxed">
        {message ?? 'Results are simulated for demonstration purposes. This is not a real detection service.'}
      </span>
    </div>
  );
}

