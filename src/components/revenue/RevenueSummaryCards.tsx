import React from 'react';
import { CalendarBlank, CheckCircle, Wallet, XCircle } from '@phosphor-icons/react';
import { Card } from '@/components/ui/Card';
import { cn, formatCurrency, formatNumber } from '@/lib/utils';
import type { RevenueSummary } from '@/types/revenue.types';

export function RevenueSummaryCards({ summary }: { summary: RevenueSummary }) {
  const items = [
    {
      label: 'Tổng doanh thu',
      value: formatCurrency(summary.totalRevenue),
      accent: 'border-l-primary-700',
      icon: Wallet,
      iconStyle: 'bg-primary-100 text-primary-700',
    },
    {
      label: 'Doanh thu tháng này',
      value: formatCurrency(summary.monthlyRevenue),
      accent: 'border-l-primary-500',
      icon: CalendarBlank,
      iconStyle: 'bg-primary-50 text-primary-600',
    },
    {
      label: 'Giao dịch thành công',
      value: formatNumber(summary.successfulTransactions),
      accent: 'border-l-success-600',
      icon: CheckCircle,
      iconStyle: 'bg-success-100 text-success-700',
    },
    {
      label: 'Giao dịch thất bại',
      value: formatNumber(summary.failedTransactions),
      accent: 'border-l-error-600',
      icon: XCircle,
      iconStyle: 'bg-error-100 text-error-700',
    },
  ];

  const hasLongValue = items.some(({ value }) => value.length > 12);

  return (
    <div className="grid auto-rows-fr grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ label, value, accent, icon: Icon, iconStyle }) => (
        <Card
          key={label}
          padding="lg"
          className={cn(
            'flex min-w-0 flex-col justify-between gap-2 border-primary-100 border-l-4 shadow-[0_1px_3px_rgba(124,58,237,0.04)] [container-type:inline-size]',
            accent
          )}
        >
          <div className="flex items-center justify-between gap-1 [@container(min-width:200px)]:gap-2">
            <p className="text-xs font-medium leading-[18px] tracking-[0.02em] text-neutral-700 [@container(min-width:200px)]:text-sm [@container(min-width:200px)]:leading-[22px] [@container(min-width:200px)]:tracking-normal">
              {label}
            </p>
            <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-xl [@container(min-width:200px)]:h-9 [@container(min-width:200px)]:w-9', iconStyle)}>
              <Icon size={20} weight="duotone" aria-hidden="true" />
            </span>
          </div>
          <p className={cn(
            'font-mono text-xl font-semibold leading-7 tabular-nums text-neutral-900 [overflow-wrap:anywhere]',
            !hasLongValue && '[@container(min-width:176px)]:text-2xl [@container(min-width:176px)]:leading-8 [@container(min-width:176px)]:tracking-[-0.01em]'
          )}>
            {value}
          </p>
        </Card>
      ))}
    </div>
  );
}
