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
  SidebarSimple,
  X,
} from '@phosphor-icons/react';
import { ADMIN_MENU_ITEMS } from '@/config/menu';
import { useLogout } from '@/hooks/useAuth';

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

const groups = [
  { label: 'Tổng quan', items: ADMIN_MENU_ITEMS.slice(0, 1) },
  { label: 'Nội dung học tập', items: ADMIN_MENU_ITEMS.slice(1, 5) },
  { label: 'Người dùng', items: ADMIN_MENU_ITEMS.slice(5, 7) },
  { label: 'Phân tích và hệ thống', items: ADMIN_MENU_ITEMS.slice(7) },
];

interface SidebarProps {
  open: boolean;
  compact: boolean;
  onClose: () => void;
  onToggle: () => void;
}

export function Sidebar({ open, compact, onClose, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const logout = useLogout();
  const closeButton = React.useRef<HTMLButtonElement>(null);
  const toggleLabel = compact ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên';

  React.useEffect(() => {
    if (open) closeButton.current?.focus();
  }, [open]);

  function handleOverlayKey(event: React.KeyboardEvent<HTMLElement>) {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
    if (event.key !== 'Tab') return;
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey ? event.target === first : event.target === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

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
    <>
      {open && (
        <div aria-hidden="true" className="fixed inset-0 z-40 bg-black/40 min-[769px]:hidden" onClick={onClose} />
      )}
      <aside
        id="admin-sidebar"
        aria-label="Thanh bên"
        role={open ? 'dialog' : undefined}
        aria-modal={open || undefined}
        onKeyDown={handleOverlayKey}
        className={`fixed inset-y-0 left-0 z-50 w-[240px] max-w-full flex-col border-r border-neutral-200 bg-white min-[769px]:flex min-[769px]:w-[var(--sidebar-width)] ${
          open ? 'flex' : 'hidden'
        }`}
      >
        <div className={`flex shrink-0 items-center gap-2 border-b border-neutral-200 ${
          compact ? 'flex-col py-3' : 'h-[var(--topbar-height)] px-4'
        }`}>
          <Image src="/Logo_khongnen.png" alt="EduMind" width={32} height={32} className="size-8 object-contain" priority />
          {!compact && (
            <div className="flex flex-1 items-center gap-2">
              <span className="text-lg font-semibold leading-[26px] text-neutral-900">EduMind</span>
              <span className="text-xs leading-[18px] text-neutral-600">Admin</span>
            </div>
          )}
          <button
            ref={closeButton}
            type="button"
            title={open ? 'Đóng menu' : toggleLabel}
            aria-label={open ? 'Đóng menu' : toggleLabel}
            onClick={open ? onClose : onToggle}
            className="grid size-10 place-items-center rounded-lg border border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100 focus-visible:outline-primary-700"
          >
            {open ? <X size={20} /> : <SidebarSimple size={20} mirrored={compact} />}
          </button>
        </div>

        <nav
          aria-label="Điều hướng quản trị"
          onKeyDown={handleMenuKey}
          className={`min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain py-4 ${compact ? 'px-2' : 'px-3'}`}
        >
          {groups.map(group => (
            <div key={group.label} role="group" aria-label={group.label} className="space-y-1">
              {!compact && <p className="px-2 pb-1 text-xs leading-[18px] text-neutral-600">{group.label}</p>}
              {group.items.map(item => {
                const Icon = ICON_MAP[item.iconName] || SquaresFour;
                const active = pathname === item.href ||
                  (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    title={item.badge ? `${item.title} (${item.badge})` : item.title}
                    onClick={open ? onClose : undefined}
                    className={`group flex h-10 items-center gap-3 rounded-lg text-sm font-medium transition-colors focus-visible:outline-primary-700 ${
                      compact ? 'justify-center' : 'px-3'
                    } ${active ? 'bg-primary-100 text-primary-800' : 'text-neutral-800 hover:bg-primary-50 hover:text-primary-800'}`}
                  >
                    <Icon size={20} weight={active ? 'fill' : 'regular'} aria-hidden="true" className="shrink-0" />
                    <span className={compact ? 'sr-only' : undefined}>{item.title}</span>
                    {compact && (
                      <span aria-hidden="true" className="pointer-events-none fixed left-16 hidden whitespace-nowrap rounded-md bg-neutral-900 px-3 py-2 text-xs font-medium leading-[18px] text-white group-hover:block group-focus-visible:block">
                        {item.title}
                      </span>
                    )}
                    {!compact && item.badge && <span className="ml-auto rounded-md bg-primary-100 px-2 text-xs text-primary-800">{item.badge}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-neutral-200 p-2">
          <button
            type="button"
            title="Đăng xuất"
            aria-label="Đăng xuất"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
            className={`flex h-10 w-full items-center gap-3 rounded-lg text-sm font-medium text-neutral-700 hover:bg-error-100 hover:text-error-700 focus-visible:outline-primary-700 disabled:opacity-50 ${compact ? 'justify-center' : 'px-4'}`}
          >
            <SignOut size={20} aria-hidden="true" />
            {!compact && (logout.isPending ? 'Đang đăng xuất…' : 'Đăng xuất')}
          </button>
        </div>
      </aside>
    </>
  );
}
