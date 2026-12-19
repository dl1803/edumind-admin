'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChartLineUp, Robot } from '@phosphor-icons/react';
import { TopBarContent } from '@/context/TopBarContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/reports/learning', label: 'Học tập', icon: ChartLineUp },
  { href: '/reports/ai', label: 'Thống kê AI', icon: Robot },
];

export function ReportTabs({ periodFilter }: { periodFilter: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-4">
      <TopBarContent breadcrumb={
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
          <span className="text-neutral-600">Báo cáo & Phân tích</span>
          <span aria-hidden="true" className="text-neutral-400">/</span>
          <span aria-current="page" className="font-medium">{TABS.find(tab => tab.href === pathname)?.label}</span>
        </nav>
      } />
      <PageHeader
        title="Báo cáo & Phân tích"
        actions={
          <div className="max-w-full [&_[role=group]]:bg-white [&_button]:min-h-8 sm:[&_button]:text-sm">
            {periodFilter}
          </div>
        }
      />
      <nav aria-label="Báo cáo" className="flex min-h-12 border-b border-neutral-200">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-w-0 flex-1 items-center justify-center gap-2 border-b-2 px-4 py-2 text-sm font-medium leading-[22px] hover:bg-primary-50 focus-visible:outline-primary-600',
                active
                  ? 'border-primary-700 text-primary-700'
                  : 'border-transparent text-neutral-600 hover:border-primary-200 hover:text-primary-700'
              )}
            >
              <Icon size={20} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
