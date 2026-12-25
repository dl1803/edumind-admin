import { CalendarBlank, CheckCircle, Wallet, XCircle } from '@phosphor-icons/react';
import { MetricCard } from '@/components/charts/MetricCard';
import { formatCurrency, formatNumber } from '@/lib/utils';
import type { RevenueSummary } from '@/types/revenue.types';

export function RevenueSummaryCards({ summary }: { summary: RevenueSummary }) {
  return (
    <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Tổng doanh thu" value={formatCurrency(summary.totalRevenue)} icon={Wallet} tone="purple" />
      <MetricCard label="Doanh thu tháng này" value={formatCurrency(summary.monthlyRevenue)} icon={CalendarBlank} tone="blue" />
      <MetricCard label="Giao dịch thành công" value={formatNumber(summary.successfulTransactions)} icon={CheckCircle} tone="green" />
      <MetricCard label="Giao dịch thất bại" value={formatNumber(summary.failedTransactions)} icon={XCircle} tone="red" />
    </div>
  );
}
