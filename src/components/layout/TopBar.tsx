'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Breadcrumb } from './Breadcrumb';
import { User, SignOut, CaretDown, List } from '@phosphor-icons/react';
import { useRouter } from 'next/navigation';
import { useAdminProfile, useLogout } from '@/hooks/useAuth';
import { useTopBar } from '@/context/TopBarContext';

interface TopBarProps {
  menuRef: React.RefObject<HTMLButtonElement>;
  menuOpen: boolean;
  onOpen: () => void;
}

export function TopBar({ menuRef, menuOpen, onOpen }: TopBarProps) {
  const account = useRef<HTMLButtonElement>(null);
  const { breadcrumb, actions } = useTopBar();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Đóng dropdown khi click ra ngoài hoặc bấm phím Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (dropdownOpen && event.key === 'Escape') {
        account.current?.focus();
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const { name, initials, email } = useAdminProfile();
  const logout = useLogout();

  return (
    <header className="sticky top-0 z-30 flex min-h-[var(--topbar-height)] shrink-0 flex-wrap items-center gap-x-3 border-b border-neutral-200 bg-white px-[var(--page-pad)]">
      <button
        type="button"
        ref={menuRef}
        aria-label="Mở menu"
        aria-controls="admin-sidebar"
        aria-expanded={menuOpen}
        onClick={onOpen}
        className="grid size-10 place-items-center rounded-lg text-neutral-800 hover:bg-primary-50 focus-visible:outline-primary-700 min-[769px]:hidden"
      >
        <List size={20} aria-hidden="true" />
      </button>
      <div className="flex min-h-[calc(var(--topbar-height)-1px)] min-w-0 flex-1 items-center overflow-x-auto whitespace-nowrap text-sm">
        {breadcrumb ?? <Breadcrumb />}
      </div>
      {actions && (
        <div className="order-last flex w-full flex-wrap items-center gap-3 whitespace-nowrap pb-2 lg:order-none lg:w-auto lg:max-w-[60%] lg:py-1 max-lg:[&>div.flex]:flex-wrap">
          {actions}
        </div>
      )}
      <div className="relative shrink-0" ref={dropdownRef}>
        <button
          type="button"
          ref={account}
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-primary-50 focus-visible:outline-primary-600"
          aria-label="Tài khoản quản trị"
          aria-expanded={dropdownOpen}
        >
          <div className="grid size-8 place-items-center rounded-full bg-primary-100 text-xs font-medium leading-[18px] text-primary-800">
            {initials}
          </div>
          <span className="hidden max-w-40 truncate text-sm font-medium text-neutral-900 xl:block">{name}</span>
          <CaretDown size={16} className="hidden text-neutral-500 lg:block" aria-hidden="true" />
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 mt-2 w-56 rounded-xl border border-primary-100 bg-white p-2 shadow-lg z-30 motion-safe:animate-fade-in">
            <div className="px-3 py-2 mb-1 border-b border-neutral-100">
              <p className="break-words text-sm font-medium leading-[22px] text-neutral-900">{name}</p>
              {email && <p className="break-all text-xs leading-[18px] tracking-[0.01em] text-neutral-500">{email}</p>}
            </div>

            <button
              type="button"
              onClick={() => {
                setDropdownOpen(false);
                router.push('/settings');
              }}
              className="w-full text-left px-3 py-2 text-sm font-medium leading-[22px] text-neutral-700 hover:bg-primary-50 hover:text-primary-700 rounded-lg flex items-center gap-2 transition"
            >
              <User size={20} aria-hidden="true" />
              <span>Cài đặt hệ thống</span>
            </button>

            <button
              type="button"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
              className="w-full text-left px-3 py-2 text-sm font-medium leading-[22px] text-error-600 hover:bg-error-100 rounded-lg flex items-center gap-2 transition"
            >
              <SignOut size={20} aria-hidden="true" />
              <span>{logout.isPending ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
