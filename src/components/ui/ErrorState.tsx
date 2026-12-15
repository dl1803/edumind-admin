'use client';

import React from 'react';
import { ArrowsClockwise, WarningCircle } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title: string;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}

export function ErrorState({ title, message, onRetry, retrying = false, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center p-8 bg-white rounded-2xl border border-red-100 text-center',
        className
      )}
    >
      <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
        <WarningCircle size={28} weight="fill" />
      </div>
      <h2 className="text-base font-semibold text-neutral-900">{title}</h2>
      {message && <p className="text-sm leading-[22px] text-neutral-500 max-w-md mt-1">{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-lg grad-nebula grad-nebula-hover text-white text-sm leading-[22px] font-medium shadow-brand-glow transition disabled:opacity-50"
        >
          <ArrowsClockwise size={20} className={retrying ? 'animate-spin' : ''} />
          <span>{retrying ? 'Đang thử lại...' : 'Thử lại ngay'}</span>
        </button>
      )}
    </div>
  );
}
