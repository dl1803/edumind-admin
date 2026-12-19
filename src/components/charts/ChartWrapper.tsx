'use client';

import React from 'react';

interface ChartWrapperProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  stretch?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function ChartWrapper({
  title,
  subtitle,
  actions,
  footer,
  stretch = false,
  children,
  className = '',
}: ChartWrapperProps) {
  return (
    <div
      className={`flex min-w-0 flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 sm:p-5 ${className}`}
    >
      <div className={stretch ? 'flex flex-1 flex-col' : undefined}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold leading-[26px] text-neutral-900">{title}</h3>
            {subtitle && <p className="mt-1 text-xs leading-[18px] text-neutral-600">{subtitle}</p>}
          </div>
          {actions && <div>{actions}</div>}
        </div>

        <div className={`relative w-full min-w-0 pt-2 min-h-[220px] ${stretch ? 'flex flex-1 flex-col' : ''}`}>
          {children}
        </div>
      </div>

      {footer && (
        <div className="mt-2 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
          {footer}
        </div>
      )}
    </div>
  );
}
