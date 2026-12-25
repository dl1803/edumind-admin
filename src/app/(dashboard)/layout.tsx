'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { TopBarProvider } from '@/context/TopBarContext';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const small = window.matchMedia('(max-width: 768px)');
    const wide = window.matchMedia('(min-width: 1280px)');
    function syncLayout() {
      setOpen(false);
      setCompact(!small.matches && !wide.matches);
    }
    syncLayout();
    small.addEventListener('change', syncLayout);
    wide.addEventListener('change', syncLayout);
    return () => {
      small.removeEventListener('change', syncLayout);
      wide.removeEventListener('change', syncLayout);
    };
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const background = content.current;
    const opener = trigger.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    background?.setAttribute('inert', '');
    return () => {
      document.body.style.overflow = previous;
      background?.removeAttribute('inert');
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <TopBarProvider route={pathname}>
      <div className={`min-h-screen bg-canvas-web [--topbar-height:60px] [--page-pad:16px] min-[769px]:[--page-pad:24px] xl:[--page-pad:32px] [--sidebar-width:0px] ${
        compact ? 'min-[769px]:[--sidebar-width:64px]' : 'min-[769px]:[--sidebar-width:240px]'
      }`}>
        <Sidebar
          open={open}
          compact={compact}
          onClose={() => setOpen(false)}
          onToggle={() => setCompact(value => !value)}
        />
        <div ref={content} className="ml-[var(--sidebar-width)] flex min-h-screen min-w-0 flex-col">
          <TopBar menuRef={trigger} menuOpen={open} onOpen={() => setOpen(true)} />
          <main className="isolate min-w-0 flex-1 overflow-y-auto p-[var(--page-pad)]">{children}</main>
        </div>
      </div>
    </TopBarProvider>
  );
}
