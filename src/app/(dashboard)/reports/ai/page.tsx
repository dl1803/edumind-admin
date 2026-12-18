'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Sparkle } from '@phosphor-icons/react';
import { ReportTabs } from '@/components/reports/ReportTabs';
import { TopQuestionsTable } from '@/components/reports/TopQuestionsTable';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { SegmentedControl, type SegmentedOption } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { TopBarContent } from '@/context/TopBarContext';
import { useAiAnalytics, useTopAiQuestions } from '@/hooks/useReports';
import type { DateRangePreset } from '@/lib/dateRange';

const AiAnalyticsView = dynamic(
  () => import('@/components/reports/AiAnalyticsView').then((m) => m.AiAnalyticsView),
  { ssr: false, loading: () => <Skeleton className="h-80 w-full" /> }
);

const PRESETS: SegmentedOption<DateRangePreset>[] = [
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: '90d', label: '90 ngày' },
];

export default function AiAnalyticsPage() {
  const [preset, setPreset] = useState<DateRangePreset>('30d');
  const analytics = useAiAnalytics(preset);
  const top = useTopAiQuestions();

  return (
    <div className="min-w-0">
      <TopBarContent
        breadcrumb={
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium leading-[18px] tracking-[0.02em] text-neutral-500">
            <span className="hidden xl:inline">Báo cáo</span>
            <span aria-hidden="true" className="hidden text-neutral-300 xl:inline">/</span>
            <h1 className="flex items-center gap-2 text-xl font-semibold leading-7 tracking-normal text-neutral-900">
              <Sparkle size={20} weight="fill" className="text-primary-600" aria-hidden="true" />
              Thống kê AI
            </h1>
          </nav>
        }
        actions={
          <SegmentedControl ariaLabel="Khoảng thời gian thống kê AI" options={PRESETS} value={preset} onChange={setPreset} />
        }
      />
      <div className="-mx-[var(--page-pad)] -mt-[var(--page-pad)] mb-[var(--page-pad)]"><ReportTabs /></div>
      <div className="space-y-6 [&_.animate-shimmer]:from-neutral-200 [&_.animate-shimmer]:via-neutral-100 [&_.animate-shimmer]:to-neutral-200">
        {analytics.isLoading || analytics.isPlaceholderData ? (
          <div role="status" aria-busy="true" className="grid grid-cols-2 gap-6 xl:grid-cols-12">
            <span className="sr-only">Đang tải thống kê AI…</span>
            {[1, 2, 3, 4].map((key) => <Skeleton key={key} className="h-24 rounded-2xl xl:col-span-3" />)}
            <Skeleton className="col-span-full h-72 rounded-2xl xl:col-span-7" />
            <Skeleton className="col-span-full h-72 rounded-2xl xl:col-span-5" />
          </div>
        ) : analytics.isError || !analytics.data ? (
          <ErrorState title="Không thể tải thống kê AI" onRetry={() => analytics.refetch()} retrying={analytics.isFetching} />
        ) : (
          <AiAnalyticsView data={analytics.data} />
        )}

        <Card padding="none" className="overflow-hidden border-primary-100 shadow-[0_1px_3px_rgba(124,58,237,0.04)]">
          <h2 className="flex items-center gap-2 px-5 py-4 text-xl font-semibold leading-7 text-neutral-900">
            <span className="grid size-8 place-items-center rounded-lg bg-violet-50 text-primary-600">
              <Sparkle size={20} weight="fill" aria-hidden="true" />
            </span>
            Câu hỏi AI phổ biến
          </h2>
          {top.isLoading ? (
            <div role="status" aria-busy="true">
              <span className="sr-only">Đang tải câu hỏi phổ biến…</span>
              <Skeleton className="h-64" />
            </div>
          ) : top.isError || !top.data ? (
            <ErrorState title="Không thể tải câu hỏi phổ biến" onRetry={() => top.refetch()} retrying={top.isFetching} />
          ) : (
            <TopQuestionsTable items={top.data} />
          )}
        </Card>
      </div>
    </div>
  );
}
