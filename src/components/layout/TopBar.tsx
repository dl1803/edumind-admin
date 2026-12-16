'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Breadcrumb } from './Breadcrumb';
import { Bell, User, SignOut, CaretDown } from '@phosphor-icons/react';
import { useRouter } from 'next/navigation';
import { useAdminProfile, useLogout } from '@/hooks/useAuth';
import { useTopBar } from '@/context/TopBarContext';

export function TopBar() {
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
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const { name, initials, email } = useAdminProfile();
  const logout = useLogout();

  return (
    <header className="h-16 bg-white border-b border-neutral-200 px-8 flex items-center justify-between sticky top-0 z-20 shrink-0">
      {/* Cụm Breadcrumb / Tiêu đề bên trái */}
      <div className="flex min-w-0 items-center gap-2 text-xs leading-[18px]">
        {breadcrumb ? breadcrumb : <Breadcrumb />}
      </div>

      {/* Cụm công cụ bên phải */}
      <div className="flex items-center gap-2 lg:gap-3">
        {actions}

        <button
          type="button"
          aria-label="Thông báo hệ thống"
          className="relative grid size-10 shrink-0 place-items-center rounded-lg text-primary-700 transition-colors hover:bg-primary-50 focus-visible:outline-primary-600"
        >
          <Bell size={24} aria-hidden="true" />
          <span className="absolute right-0 top-0 min-w-5 rounded-md border border-white bg-error-600 text-xs font-medium leading-[18px] tracking-[0.02em] text-white">
            3
          </span>
        </button>

        {/* User Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-primary-50 focus-visible:outline-primary-600"
            aria-label="Tài khoản quản trị"
            aria-expanded={dropdownOpen}
          >
            <div className="grid size-8 place-items-center rounded-full bg-primary-700 text-xs font-medium leading-[18px] tracking-[0.02em] text-white">
              {initials}
            </div>
            <CaretDown size={20} className="hidden text-neutral-500 lg:block" aria-hidden="true" />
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
                <span>Đăng xuất</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
