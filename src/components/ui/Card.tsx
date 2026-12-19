import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  glass?: boolean;
  onClick?: () => void;
  as?: keyof JSX.IntrinsicElements;
}

export function Card({ children, className, glass = false, onClick, as: Tag = 'div' }: CardProps) {
  return (
    <Tag
      onClick={onClick}
      className={cn(
        'rounded-xl border',
        glass
          ? 'bg-surface-glass backdrop-blur-sm border-border-glass'
          : 'bg-surface border-border-glass',
        onClick && 'cursor-pointer hover:border-border-subtle transition-colors',
        className
      )}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('px-5 pt-5 pb-4 border-b border-border-glass', className)}>{children}</div>;
}

export function CardBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  trendUp,
  color = 'primary',
  className,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  color?: 'primary' | 'secondary' | 'high' | 'medium' | 'low';
  className?: string;
}) {
  const colorMap = {
    primary: 'text-primary bg-primary/10',
    secondary: 'text-secondary bg-secondary/10',
    high: 'text-risk-high bg-risk-high/10',
    medium: 'text-risk-medium bg-risk-medium/10',
    low: 'text-risk-low bg-risk-low/10',
  };

  return (
    <div className={cn('bg-surface rounded-xl border border-border-glass p-5', className)}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium text-text-muted uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-text-primary mt-1">{value}</p>
          {trend && (
            <p className={cn('text-xs mt-1', trendUp ? 'text-risk-low' : 'text-risk-high')}>
              {trendUp ? '↑' : '↓'} {trend}
            </p>
          )}
        </div>
        <div className={cn('p-2.5 rounded-lg', colorMap[color])}>{icon}</div>
      </div>
    </div>
  );
}

