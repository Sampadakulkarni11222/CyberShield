import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { RiskLevel, ScanCategory } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  if (!dateString || dateString === 'Never') return 'Never';
  try {
    const d = new Date(dateString);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

export function formatRelativeTime(dateString: string): string {
  if (!dateString || dateString === 'Never') return 'Never';
  try {
    const now = new Date();
    const d = new Date(dateString);
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(dateString);
  } catch {
    return dateString;
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getRiskConfig(risk: RiskLevel) {
  const configs = {
    low: {
      label: 'Low Risk',
      color: 'text-risk-low',
      bgColor: 'bg-risk-low/10',
      borderColor: 'border-risk-low/30',
      dotColor: 'bg-risk-low',
      icon: '✓',
      description: 'No significant threats detected.',
    },
    medium: {
      label: 'Medium Risk',
      color: 'text-risk-medium',
      bgColor: 'bg-risk-medium/10',
      borderColor: 'border-risk-medium/30',
      dotColor: 'bg-risk-medium',
      icon: '⚠',
      description: 'Suspicious indicators present. Exercise caution.',
    },
    high: {
      label: 'High Risk',
      color: 'text-risk-high',
      bgColor: 'bg-risk-high/10',
      borderColor: 'border-risk-high/30',
      dotColor: 'bg-risk-high',
      icon: '✕',
      description: 'Confirmed threat indicators. Do not proceed.',
    },
    inconclusive: {
      label: 'Inconclusive',
      color: 'text-risk-inconclusive',
      bgColor: 'bg-risk-inconclusive/10',
      borderColor: 'border-risk-inconclusive/30',
      dotColor: 'bg-risk-inconclusive',
      icon: '?',
      description: 'Safety could not be confirmed.',
    },
  };
  return configs[risk] ?? configs.inconclusive;
}

export function getScanCategoryLabel(category: ScanCategory): string {
  const labels: Record<ScanCategory, string> = {
    url: 'URL / Website',
    email: 'Email',
    whatsapp: 'WhatsApp',
    file: 'File',
    image: 'Image / QR Code',
    video: 'Video',
  };
  return labels[category] ?? category;
}

export function generateScanId(): string {
  const prefix = 'CS';
  const num = Math.floor(80000 + Math.random() * 19999);
  return `${prefix}-${num}`;
}

export function generateId(): string {
  return `id-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.substring(0, maxLen) + '…';
}

