'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ThemeMode = 'dark' | 'light';

interface ThemeContextType {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('dark');
  const [mounted, setMounted] = useState(false);

  const applyTheme = (mode: ThemeMode) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-theme', mode);
    root.classList.remove('dark', 'light');
    root.classList.add(mode);
    root.style.colorScheme = mode;
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem('cs_theme') as ThemeMode | null;
      const initial: ThemeMode = saved === 'light' || saved === 'dark' ? saved : 'dark';
      setThemeState(initial);
      applyTheme(initial);
    } catch {
      applyTheme('dark');
    }
    setMounted(true);
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    applyTheme(mode);
    try {
      localStorage.setItem('cs_theme', mode);
    } catch {
      /* ignore */
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ theme: mounted ? theme : 'dark', toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

export function ThemeToggle({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to Light Teal Theme' : 'Switch to Dark Teal Theme'}
      title={isDark ? 'Switch to Light Theme (Teal)' : 'Switch to Dark Theme (Teal)'}
      className={cn(
        'inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-surface-raised/90 text-text-primary',
        'hover:border-primary hover:bg-primary/15 transition-all duration-200 font-semibold select-none shadow-glass-sm shrink-0',
        compact ? 'p-2' : 'px-2.5 sm:px-3.5 py-2 text-xs',
        className
      )}
    >
      {isDark ? (
        <>
          <Sun size={16} className="text-primary shrink-0" />
          {!compact && <span className="hidden md:inline">Light Theme</span>}
        </>
      ) : (
        <>
          <Moon size={16} className="text-primary shrink-0" />
          {!compact && <span className="hidden md:inline">Dark Theme</span>}
        </>
      )}
    </button>
  );
}

