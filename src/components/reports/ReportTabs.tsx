'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChartLineUp, Robot } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/reports/learning', label: 'Phân tích hành vi học tập', icon: ChartLineUp },
  { href: '/reports/ai', label: 'Giám sát AI Trợ giảng', icon: Robot },
];

export function ReportTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Báo cáo" className="grid min-h-12 grid-cols-2 border-b border-primary-100 bg-white">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center justify-center gap-2 border-b-2 px-4 py-2 text-center text-xs font-medium leading-[18px] tracking-[0.02em] transition-colors hover:bg-primary-50/40 focus-visible:outline-primary-600',
              active
                ? 'border-primary-700 text-primary-700'
                : 'border-transparent text-neutral-500 hover:border-primary-200 hover:text-primary-700'
            )}
          >
            <Icon size={24} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
