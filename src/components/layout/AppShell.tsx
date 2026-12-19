'use client';

import React, { useState } from 'react';
import { Sidebar, MobileNav, TopBar } from '@/components/navigation/Sidebar';
import { CyberBackground } from '@/components/ui/CyberBackground';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-background relative text-text-primary">
      {/* Background Page Layer */}
      <CyberBackground variant="default" showGrid={true} />

      {/* Desktop sidebar */}
      <div className="hidden lg:flex z-20 shrink-0">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </div>

      {/* Mobile nav drawer */}
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Main content viewport — full width */}
      <div className="flex flex-col flex-1 min-w-0 min-h-screen overflow-x-hidden z-10 relative">
        <TopBar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 w-full">
          <div className="p-3.5 sm:p-6 lg:p-8 w-full max-w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
