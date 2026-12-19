import React from 'react';
import { cn, getRiskConfig } from '@/lib/utils';
import { RiskLevel } from '@/types';
import { ShieldCheck, ShieldAlert, ShieldX, ShieldQuestion } from 'lucide-react';

interface RiskBadgeProps {
  risk: RiskLevel;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

export function RiskBadge({ risk, size = 'md', showIcon = true, className }: RiskBadgeProps) {
  const config = getRiskConfig(risk);
  const icons: Record<RiskLevel, React.ReactNode> = {
    low: <ShieldCheck size={size === 'sm' ? 11 : size === 'lg' ? 16 : 13} />,
    medium: <ShieldAlert size={size === 'sm' ? 11 : size === 'lg' ? 16 : 13} />,
    high: <ShieldX size={size === 'sm' ? 11 : size === 'lg' ? 16 : 13} />,
    inconclusive: <ShieldQuestion size={size === 'sm' ? 11 : size === 'lg' ? 16 : 13} />,
  };

  const sizes = {
    sm: 'text-[10px] px-1.5 py-0.5 gap-1',
    md: 'text-xs px-2 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded font-medium border',
        config.color,
        config.bgColor,
        config.borderColor,
        sizes[size],
        className
      )}
    >
      {showIcon && icons[risk]}
      {config.label}
    </span>
  );
}

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  enabled: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  connected: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  production: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  validated: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  success: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  resolved: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  mitigated: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  approved: 'bg-risk-low/10 text-risk-low border-risk-low/30',
  
  pending: 'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  processing: 'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  warning: 'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  investigating: 'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  monitoring: 'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  staging: 'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  open: 'bg-secondary/10 text-secondary border-secondary/30',
  needs_review: 'bg-secondary/10 text-secondary border-secondary/30',

  high: 'bg-risk-high/10 text-risk-high border-risk-high/30',
  critical: 'bg-risk-high/10 text-risk-high border-risk-high/30',
  suspended: 'bg-risk-high/10 text-risk-high border-risk-high/30',
  disabled: 'bg-risk-high/10 text-risk-high border-risk-high/30',
  escalated: 'bg-risk-high/10 text-risk-high border-risk-high/30',
  rejected: 'bg-risk-high/10 text-risk-high border-risk-high/30',
  failure: 'bg-risk-high/10 text-risk-high border-risk-high/30',

  unavailable: 'bg-text-muted/10 text-text-muted border-text-muted/30',
  deprecated: 'bg-text-muted/10 text-text-muted border-text-muted/30',
  inconclusive: 'bg-text-muted/10 text-text-muted border-text-muted/30',
  false_positive: 'bg-text-muted/10 text-text-muted border-text-muted/30',
  confirmed_threat: 'bg-risk-high/10 text-risk-high border-risk-high/30',
  needs_configuration: 'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  flagged: 'bg-risk-medium/10 text-risk-medium border-risk-medium/30',
  dismissed: 'bg-text-muted/10 text-text-muted border-text-muted/30',
};

const STATUS_LABELS: Record<string, string> = {
  needs_review: 'Needs Review',
  confirmed_threat: 'Confirmed Threat',
  false_positive: 'False Positive',
  needs_configuration: 'Needs Config',
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? 'bg-text-muted/10 text-text-muted border-text-muted/30';
  const label = STATUS_LABELS[status] ?? status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <span
      className={cn(
        'inline-flex items-center rounded text-[10px] font-medium px-1.5 py-0.5 border capitalize',
        style,
        className
      )}
    >
      {label}
    </span>
  );
}

