'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SquaresFour,
  BookOpen,
  FilmStrip,
  Database,
  ListChecks,
  ChalkboardTeacher,
  Users,
  CurrencyCircleDollar,
  ChartBar,
  Gear,
  SignOut,
  IconProps,
} from '@phosphor-icons/react';
import { ADMIN_MENU_ITEMS } from '@/config/menu';
import { useAdminProfile, useLogout } from '@/hooks/useAuth';

// Bản đồ Icon Phosphor
const ICON_MAP: Record<string, React.ComponentType<IconProps>> = {
  SquaresFour,
  BookOpen,
  FilmStrip,
  Database,
  ListChecks,
  ChalkboardTeacher,
  Users,
  CurrencyCircleDollar,
  ChartBar,
  Gear,
};

export function Sidebar() {
  const pathname = usePathname();

  const { name, initials } = useAdminProfile();
  const logout = useLogout();

  function handleMenuKey(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const links = Array.from(event.currentTarget.querySelectorAll('a'));
    const index = links.findIndex(link => link === event.target);
    if (index < 0) return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    links[(index + step + links.length) % links.length].focus();
  }

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-[var(--sidebar-width)] select-none flex-col border-r border-primary-100 bg-white shadow-sidebar motion-safe:transition-[width] motion-safe:duration-200">
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-center gap-3 border-b border-primary-100 xl:justify-start xl:px-5">
          <Image
            src="/Logo_khongnen.png"
            alt="EduMind Logo"
            width={32}
            height={32}
            className="size-8 shrink-0 object-contain"
            priority
          />
          <div className="hidden whitespace-nowrap xl:block">
            <span className="block text-xl font-semibold leading-7 text-nebula">
              EduMind
            </span>
            <span className="block text-xs font-medium uppercase leading-[18px] tracking-[0.02em] text-primary-700">
              Admin Portal
            </span>
          </div>
        </div>

        {/* 10 Navigation Menu Items */}
        <nav className="space-y-1 px-2 py-4 xl:px-3" aria-label="Điều hướng quản trị" onKeyDown={handleMenuKey}>
          {ADMIN_MENU_ITEMS.map((item) => {
            const IconComponent = ICON_MAP[item.iconName] || SquaresFour;
            const isActive =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                title={item.badge ? `${item.title} (${item.badge})` : item.title}
                className={`flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border-l-4 py-2.5 pr-1 text-sm leading-[22px] transition-colors focus-visible:outline-primary-600 xl:justify-start xl:px-3.5 ${
                  isActive
                    ? 'border-purple-600 bg-primary-50 font-bold text-primary-800'
                    : 'border-transparent font-medium text-neutral-600 hover:bg-primary-50/70 hover:text-primary-800'
                }`}
              >
                <IconComponent
                  size={24}
                  aria-hidden="true"
                  weight={isActive ? 'fill' : 'regular'}
                  className={isActive ? 'shrink-0 text-purple-600' : 'shrink-0 text-primary-400'}
                />
                <span className="sr-only xl:not-sr-only">{item.title}</span>

                {item.badge && (
                  <span
                    className={`ml-auto hidden min-w-6 rounded-md px-1 text-center text-xs font-medium leading-[18px] tracking-[0.02em] tabular-nums xl:block ${
                      item.href === '/videos' ? 'bg-warning-100 text-warning-700' : 'bg-primary-100 text-primary-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Admin Profile & Logout Footer */}
      <div className="shrink-0 border-t border-primary-100 p-2 xl:p-4">
        <div className="flex items-center justify-center xl:justify-between">
          <div className="hidden min-w-0 items-center gap-3 xl:flex">
            <div className="grad-nebula grid size-8 shrink-0 place-items-center rounded-full text-xs font-medium leading-[18px] tracking-[0.02em] text-white">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium leading-[22px] text-neutral-900">{name}</p>
              <p className="truncate text-xs leading-[18px] tracking-[0.01em] text-neutral-500">
                Quản trị viên
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
            className="grid size-11 shrink-0 place-items-center rounded-lg text-neutral-500 transition-colors hover:bg-error-100 hover:text-error-600 focus-visible:outline-primary-600"
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <SignOut size={24} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
