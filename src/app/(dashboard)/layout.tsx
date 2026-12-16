import React from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { TopBarProvider } from '@/context/TopBarContext';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TopBarProvider>
      <div className="flex min-h-screen bg-canvas-web [--sidebar-width:4rem] xl:[--sidebar-width:16rem]">
        <Sidebar />
        <div className="ml-[var(--sidebar-width)] flex min-h-screen min-w-0 flex-1 flex-col motion-safe:transition-[margin-left] motion-safe:duration-200">
          <TopBar />
          <main className="flex-1 p-8 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </TopBarProvider>
  );
}
