'use client';

import React from 'react';
import Link from 'next/link';
import {
  CurrencyCircleDollar, Users, Sparkle, FilmStrip, ArrowUpRight, ArrowDownRight, WarningCircle,
} from '@phosphor-icons/react';
import type { KpiStat } from '@/types/dashboard.types';

const appearances = {
  revenue: {
    Icon: CurrencyCircleDollar,
    surface: 'from-success-100/80 border-success-600/20 group-hover:border-success-600',
    icon: 'bg-success-700',
  },
  students: {
    Icon: Users,
    surface: 'from-info-100 border-info-600/20 group-hover:border-info-600',
    icon: 'bg-info-600',
  },
  ai_questions: {
    Icon: Sparkle,
    surface: 'from-primary-100 border-primary-200 group-hover:border-primary-600',
    icon: 'bg-primary-700',
  },
  videos: {
    Icon: FilmStrip,
    surface: 'from-pink-100 border-pink-200 group-hover:border-pink-500',
    icon: 'bg-pink-600',
  },
};

export function KpiCard({ stat }: { stat: KpiStat }) {
  const { Icon, surface, icon } = appearances[stat.type];
  const content = (
    <div className={`flex h-full min-w-0 flex-col gap-2 rounded-xl border bg-white bg-gradient-to-bl to-white to-70% p-4 transition-colors 2xl:p-5 ${surface}`}>
      <div className="flex items-center justify-between gap-2 text-sm font-semibold leading-[22px] text-neutral-800">
        {stat.label}
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-white ${icon}`}>
          <Icon size={24} weight="duotone" aria-hidden="true" />
        </span>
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
      <div className="mt-auto flex min-h-6 flex-wrap items-center gap-2 text-xs leading-[18px]">
        {stat.type === 'videos' ? (
          <>
            <span className="text-neutral-600">{stat.statusText}</span>
            <span className="ml-auto flex items-center gap-1 font-medium text-pink-700 group-hover:underline">
              Chi tiết <ArrowUpRight size={16} aria-hidden="true" />
            </span>
          </>
        ) : (
          <>
            <span className={`flex h-6 items-center gap-1 rounded-md px-2 font-semibold tabular-nums ${stat.isPositive ? 'bg-success-100 text-success-700' : 'bg-error-100 text-error-700'}`}>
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
