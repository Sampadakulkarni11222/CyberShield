'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Shield, LayoutDashboard, Globe, Mail, MessageSquare, FileText, Image, Video,
  History, User, Settings, Bell, ChevronLeft, ChevronRight, Menu, X,
  Search, AlertTriangle, Users, Database, Activity, ShieldAlert, Zap,
  BookOpen, Flag, Briefcase, ClipboardList, Server, Key, LogOut, LogIn,
  BarChart2, Lock, FileBarChart, HardDrive, Siren, Bug, QrCode
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth';
import { ThemeToggle } from '@/lib/theme';
import { QrScannerModal } from '@/components/scanner/QrScannerModal';
import { UserRole } from '@/types';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

function getNavConfig(role: UserRole): NavGroup[] {
  if (role === 'user') {
    return [
      {
        label: 'Overview',
        items: [
          { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard size={17} /> },
        ],
      },
      {
        label: 'Scanners',
        items: [
          { label: 'URL / Website', href: '/scanner/url', icon: <Globe size={17} /> },
          { label: 'Email', href: '/scanner/email', icon: <Mail size={17} /> },
          { label: 'WhatsApp', href: '/scanner/whatsapp', icon: <MessageSquare size={17} /> },
          { label: 'File', href: '/scanner/file', icon: <FileText size={17} /> },
          { label: 'QR Code / Image', href: '/scanner/image', icon: <QrCode size={17} /> },
          { label: 'Video', href: '/scanner/video', icon: <Video size={17} /> },
        ],
      },
      {
        label: 'Account',
        items: [
          { label: 'Scan History', href: '/history', icon: <History size={17} /> },
          { label: 'Profile & Settings', href: '/profile', icon: <User size={17} /> },
        ],
      },
      {
        label: 'Protection',
        items: [
          { label: 'Browser Extension', href: '/browser-protection', icon: <Shield size={17} /> },
          { label: 'Messaging Guard', href: '/messaging-protection', icon: <Zap size={17} /> },
        ],
      },
    ];
  }

  if (role === 'analyst') {
    return [
      {
        label: 'Console',
        items: [
          { label: 'Dashboard', href: '/analyst/dashboard', icon: <LayoutDashboard size={17} /> },
        ],
      },
      {
        label: 'Investigation',
        items: [
          { label: 'Queue', href: '/analyst/investigations', icon: <Search size={17} /> },
          { label: 'Cases', href: '/analyst/cases', icon: <Briefcase size={17} /> },
          { label: 'Threat Intelligence', href: '/analyst/threat-intelligence', icon: <AlertTriangle size={17} /> },
        ],
      },
      {
        label: 'Review',
        items: [
          { label: 'False Positives', href: '/analyst/false-positives', icon: <Flag size={17} /> },
          { label: 'Reports', href: '/analyst/reports', icon: <ClipboardList size={17} /> },
          { label: 'Feedback', href: '/analyst/feedback', icon: <BookOpen size={17} /> },
        ],
      },
      {
        label: 'Scanners',
        items: [
          { label: 'URL / Website', href: '/scanner/url', icon: <Globe size={17} /> },
          { label: 'Email', href: '/scanner/email', icon: <Mail size={17} /> },
          { label: 'QR Code / Image', href: '/scanner/image', icon: <QrCode size={17} /> },
          { label: 'File', href: '/scanner/file', icon: <FileText size={17} /> },
        ],
      },
      {
        label: 'Account',
        items: [{ label: 'Profile', href: '/analyst/profile', icon: <User size={17} /> }],
      },
    ];
  }

  // admin
  return [
    {
      label: 'Administration',
      items: [
        { label: 'Dashboard', href: '/admin/dashboard', icon: <LayoutDashboard size={17} /> },
      ],
    },
    {
      label: 'User Management',
      items: [
        { label: 'All Users', href: '/admin/users', icon: <Users size={17} /> },
        { label: 'Analysts', href: '/admin/analysts', icon: <ShieldAlert size={17} /> },
        { label: 'Roles & Permissions', href: '/admin/roles', icon: <Key size={17} /> },
      ],
    },
    {
      label: 'Scanner & Rules',
      items: [
        { label: 'Scanner Settings', href: '/admin/scanner-settings', icon: <Settings size={17} /> },
        { label: 'Detection Rules', href: '/admin/detection-rules', icon: <Bug size={17} /> },
        { label: 'Integrations', href: '/admin/integrations', icon: <Server size={17} /> },
        { label: 'System Health', href: '/admin/system-health', icon: <Activity size={17} /> },
      ],
    },
    {
      label: 'AI & Data',
      items: [
        { label: 'Models', href: '/admin/models', icon: <Zap size={17} /> },
        { label: 'Datasets', href: '/admin/datasets', icon: <Database size={17} /> },
        { label: 'Model Evaluation', href: '/admin/model-evaluation', icon: <BarChart2 size={17} /> },
      ],
    },
    {
      label: 'Operations',
      items: [
        { label: 'Audit Logs', href: '/admin/audit-logs', icon: <Lock size={17} /> },
        { label: 'Incidents', href: '/admin/incidents', icon: <Siren size={17} /> },
        { label: 'Backup & Recovery', href: '/admin/backup-recovery', icon: <HardDrive size={17} /> },
        { label: 'Reports', href: '/admin/reports', icon: <FileBarChart size={17} /> },
      ],
    },
    {
      label: 'Account',
      items: [{ label: 'Profile', href: '/admin/profile', icon: <User size={17} /> }],
    },
  ];
}

/* ── Single nav item ──────────────────────────────────────── */
function NavItemEl({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const pathname = usePathname();
  const isActive =
    pathname === item.href ||
    (item.href !== '/dashboard' &&
      item.href !== '/analyst/dashboard' &&
      item.href !== '/admin/dashboard' &&
      pathname?.startsWith(item.href));

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      className={cn(
        'sidebar-item',
        isActive && 'active'
      )}
    >
      <span
        className={cn(
          'shrink-0 transition-colors duration-200',
          isActive ? 'text-primary' : 'text-text-muted group-hover:text-text-secondary'
        )}
      >
        {item.icon}
      </span>

      {!collapsed && (
        <span className="truncate text-sm">{item.label}</span>
      )}

      {!collapsed && item.badge !== undefined && (
        <span className="ml-auto text-xs bg-primary/15 text-primary rounded px-1.5 py-0.5 font-semibold font-mono">
          {item.badge}
        </span>
      )}

      {collapsed && isActive && (
        <span className="absolute right-1 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
      )}
    </Link>
  );
}

/* ── Role color helper ────────────────────────────────────── */
function rolePill(role: UserRole) {
  if (role === 'admin') return 'bg-secondary/15 text-secondary border border-secondary/25';
  if (role === 'analyst') return 'bg-risk-medium/15 text-risk-medium border border-risk-medium/25';
  return 'bg-primary/15 text-primary border border-primary/25';
}

/* ── Desktop Sidebar ──────────────────────────────────────── */
export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;
  const navConfig = getNavConfig(user.role);

  return (
    <aside
      className={cn(
        'flex flex-col border-r border-border-glass transition-all duration-300 z-30 relative h-screen sticky top-0',
        'bg-surface/90 backdrop-blur-xl shadow-glass',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Top gradient line */}
      <div
        className="absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgb(var(--primary-rgb) / 0.45), transparent)' }}
      />

      {/* Logo / Brand */}
      <Link
        href="/"
        className={cn(
          'flex items-center gap-3 px-4 py-4 border-b border-border-glass shrink-0',
          collapsed && 'justify-center px-2'
        )}
      >
        <div
          className="size-9 rounded-xl flex items-center justify-center shrink-0 animate-glow-pulse"
          style={{
            background: 'linear-gradient(135deg, rgb(var(--primary-rgb) / 0.22), rgb(var(--secondary-rgb) / 0.12))',
            border: '1px solid rgb(var(--primary-rgb) / 0.4)',
          }}
        >
          <Shield size={18} className="text-primary" />
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold text-text-primary tracking-tight">
                Cyber<span className="text-primary">Shield</span>
              </span>
            </div>
            <span
              className={cn(
                'inline-block text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded mt-0.5',
                rolePill(user.role)
              )}
            >
              {user.role}
            </span>
          </div>
        )}
      </Link>

      {/* Nav items */}
      <nav
        className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4"
        aria-label="Main navigation"
      >
        {navConfig.map((group, gi) => (
          <div key={gi}>
            {group.label && !collapsed && (
              <p className="text-[11px] uppercase font-bold tracking-widest text-text-muted px-2.5 mb-1.5 mt-1">
                {group.label}
              </p>
            )}
            {group.label && collapsed && gi > 0 && (
              <div className="my-2 border-t border-border-glass opacity-40 mx-2" />
            )}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavItemEl key={item.href} item={item} collapsed={collapsed} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Status indicator (desktop) */}
      {!collapsed && (
        <div className="px-3 py-2.5 mx-2.5 mb-2 rounded-xl bg-risk-low/10 border border-risk-low/25">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-risk-low animate-pulse" />
            <span className="text-xs font-mono font-semibold text-risk-low">All systems nominal</span>
          </div>
        </div>
      )}

      {/* Footer controls */}
      <div className={cn('border-t border-border-glass p-2.5 space-y-1 shrink-0')}>
        <button
          onClick={async () => { await logout(); router.push('/'); }}
          className={cn(
            'flex items-center gap-2.5 w-full rounded-lg px-2.5 py-2 text-sm text-text-muted hover:text-risk-high hover:bg-risk-high/10 transition-all duration-200',
            collapsed && 'justify-center'
          )}
          title={collapsed ? 'Sign out' : undefined}
        >
          <LogOut size={16} />
          {!collapsed && <span className="text-sm font-medium">Sign Out</span>}
        </button>
        <button
          onClick={onToggle}
          className={cn(
            'flex items-center gap-2.5 w-full rounded-lg px-2.5 py-2 text-sm text-text-muted hover:text-primary hover:bg-primary/10 transition-all duration-200',
            collapsed && 'justify-center'
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight size={16} />
          ) : (
            <>
              <ChevronLeft size={16} />
              <span className="text-sm font-medium">Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}

/* ── Mobile Sidebar ───────────────────────────────────────── */
export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;
  const navConfig = getNavConfig(user.role);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 flex flex-col border-r border-border-glass transition-transform duration-300',
          'bg-surface/95 backdrop-blur-xl shadow-glass',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-border-glass">
          <Link href="/" className="flex items-center gap-2.5" onClick={onClose}>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--primary-rgb) / 0.22), rgb(var(--secondary-rgb) / 0.12))',
                border: '1px solid rgb(var(--primary-rgb) / 0.35)',
              }}
            >
              <Shield size={18} className="text-primary" />
            </div>
            <span className="font-bold text-base text-text-primary">
              Cyber<span className="text-primary">Shield</span>
            </span>
          </Link>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-raised transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
          {navConfig.map((group, gi) => (
            <div key={gi}>
              {group.label && (
                <p className="text-[11px] uppercase font-bold tracking-widest text-text-muted px-2.5 mb-1.5">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => (
                  <div key={item.href} onClick={onClose}>
                    <NavItemEl item={item} collapsed={false} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* User + logout */}
        <div className="border-t border-border-glass p-3 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <div
              className="size-9 rounded-full flex items-center justify-center text-sm font-bold text-primary flex-shrink-0"
              style={{ background: 'rgb(var(--primary-rgb) / 0.14)', border: '1px solid rgb(var(--primary-rgb) / 0.3)' }}
            >
              {user.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-text-primary truncate">{user.name}</p>
              <p className="text-xs text-text-muted truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={async () => { await logout(); router.push('/'); onClose(); }}
            className="flex items-center gap-2.5 w-full rounded-lg px-2.5 py-2 text-sm text-text-muted hover:text-risk-high hover:bg-risk-high/10 transition-all"
          >
            <LogOut size={16} />
            <span className="text-sm">Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

/* ── Top Bar ──────────────────────────────────────────────── */
export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const getTitle = () => {
    if (!pathname) return 'CyberShield';
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) return 'Dashboard';
    return segments[segments.length - 1]
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const roleColor: Record<UserRole, string> = {
    admin: 'text-secondary',
    analyst: 'text-risk-medium',
    user: 'text-primary',
    guest: 'text-text-muted',
  };

  return (
    <>
      <header className="min-h-16 py-2 flex items-center justify-between gap-2 px-3 sm:px-6 border-b border-border-glass shrink-0 relative bg-surface/85 backdrop-blur-xl z-20">
        {/* Left */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {user ? (
            <button
              onClick={onMenuClick}
              className="lg:hidden text-text-muted hover:text-primary transition-colors p-1.5 rounded-lg hover:bg-primary/10 shrink-0"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
          ) : (
            <Link href="/" className="flex items-center gap-2 group shrink-0">
              <div
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--primary-rgb) / 0.25), rgb(var(--secondary-rgb) / 0.15))',
                  border: '1px solid rgb(var(--primary-rgb) / 0.45)',
                }}
              >
                <Shield size={17} className="text-primary" />
              </div>
              <span className="text-sm sm:text-base font-black text-text-primary tracking-tight">
                Cyber<span className="text-primary">Shield</span>
              </span>
            </Link>
          )}

          <div className={cn('items-center gap-2 min-w-0', user ? 'flex' : 'hidden sm:flex')}>
            <div className="hidden sm:block w-px h-5 bg-border-glass shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-text-primary truncate max-w-[140px] sm:max-w-none">{getTitle()}</h2>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Quick QR Code Scanner Trigger */}
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-primary/35 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold font-mono transition-all"
            title="Scan QR Code (jsQR Camera or Image)"
            aria-label="Scan QR Code"
          >
            <QrCode size={16} />
            <span className="hidden md:inline">Scan QR Code</span>
          </button>

          {/* Dark / Light Teal Theme Toggle */}
          <ThemeToggle />

          {/* Live shield indicator */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono bg-risk-low/10 border border-risk-low/25">
            <div className="w-2 h-2 rounded-full bg-risk-low animate-pulse" />
            <span className="text-risk-low font-semibold">Protected</span>
          </div>

          {user ? (
            <>
              <button
                className="relative p-2 rounded-lg text-text-muted hover:text-primary hover:bg-primary/10 transition-all"
                aria-label="Notifications"
              >
                <Bell size={18} />
                <span
                  className="absolute top-1.5 right-1.5 size-2 rounded-full bg-risk-high animate-pulse"
                  aria-hidden="true"
                />
              </button>

              <div className="flex items-center gap-2 pl-2 border-l border-border-glass">
                <div
                  className="size-8 rounded-full flex items-center justify-center text-sm font-bold text-primary shrink-0"
                  style={{ background: 'rgb(var(--primary-rgb) / 0.14)', border: '1px solid rgb(var(--primary-rgb) / 0.3)' }}
                >
                  {user.name[0]}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-bold text-text-primary leading-tight">{user.name}</p>
                  <p className={cn('text-[11px] leading-tight capitalize font-mono font-semibold', roleColor[user.role])}>
                    {user.role}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 border-l border-border-glass">
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold font-mono transition-all whitespace-nowrap"
              >
                <LogIn size={15} />
                <span>Sign In</span>
              </Link>
              <Link
                href="/auth/register"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-glow text-xs font-bold font-mono whitespace-nowrap"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </header>

      <QrScannerModal open={qrModalOpen} onClose={() => setQrModalOpen(false)} />
    </>
  );
}
