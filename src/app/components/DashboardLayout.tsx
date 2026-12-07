'use client';

import React from 'react';
import { Sidebar } from '@/app/components/Sidebar';
import { DashboardHeader } from '@/app/components/DashboardHeader';
import { useFirewallStore } from '@/lib/store';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const sidebarCollapsed = useFirewallStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useFirewallStore((s) => s.toggleSidebar);

  return (
    <div className="flex min-h-screen bg-[#FAF9F7] text-[#101C2C] antialiased">
      <Sidebar isOpen={!sidebarCollapsed} toggleSidebar={toggleSidebar} />
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden transition-all duration-300 ease-in-out">
        <DashboardHeader toggleSidebar={toggleSidebar} />
        <main className="flex-1 p-6 space-y-6 transition-all duration-300 ease-in-out">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
