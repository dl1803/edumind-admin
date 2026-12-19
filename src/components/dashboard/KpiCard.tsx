'use client';

import React from 'react';
import Link from 'next/link';
import {
  CurrencyCircleDollar, Users, Sparkle, FilmStrip, ArrowUpRight, ArrowDownRight, WarningCircle,
} from '@phosphor-icons/react';
import type { KpiStat } from '@/types/dashboard.types';

const icons = {
  revenue: CurrencyCircleDollar,
  students: Users,
  ai_questions: Sparkle,
  videos: FilmStrip,
};

export function KpiCard({ stat }: { stat: KpiStat }) {
  const Icon = icons[stat.type];
  const content = (
    <div className="flex h-full min-w-0 flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-4 transition-colors group-hover:border-primary-300 2xl:p-5">
      <div className="flex items-center gap-2 text-sm leading-[22px] text-neutral-700">
        <Icon size={20} aria-hidden="true" />
        {stat.label}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[32px] font-bold leading-10 text-neutral-900 tabular-nums [overflow-wrap:anywhere]">
          {stat.value}
        </p>
        {stat.type === 'videos' && stat.errorCount ? (
          <span className="flex items-center gap-1 rounded-full bg-error-100 px-2 py-1 text-xs font-medium leading-[18px] text-error-700">
            <WarningCircle size={16} aria-hidden="true" /> {stat.errorCount} lỗi
          </span>
        ) : null}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 text-xs leading-[18px]">
        {stat.type === 'videos' ? (
          <>
            <span className="text-neutral-600">{stat.statusText}</span>
            <span className="ml-auto flex items-center gap-1 font-medium text-primary-700 group-hover:underline">
              Chi tiết <ArrowUpRight size={16} aria-hidden="true" />
            </span>
          </>
        ) : (
          <>
            <span className={`flex items-center gap-1 font-semibold tabular-nums ${stat.isPositive ? 'text-success-700' : 'text-error-700'}`}>
              {stat.isPositive ? <ArrowUpRight size={16} aria-hidden="true" /> : <ArrowDownRight size={16} aria-hidden="true" />}
              {stat.isPositive ? `+${stat.deltaPercent}%` : `-${stat.deltaPercent}%`}
            </span>
            <span className="text-neutral-600">{stat.deltaLabel}</span>
          </>
        )}
      </div>
    </div>
  );

  return stat.linkHref ? (
    <Link href={stat.linkHref} className="group min-w-0 rounded-xl focus-visible:outline-primary-700">
      {content}
    </Link>
  ) : content;
}
