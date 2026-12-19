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
    <div className="min-w-0 space-y-5">
      <ReportTabs />
      <div className="flex [&_[role=group]]:bg-white [&_button]:min-h-8 sm:[&_button]:text-sm">
        <SegmentedControl ariaLabel="Khoảng thời gian thống kê AI" options={PRESETS} value={preset} onChange={setPreset} />
      </div>
      <div className="space-y-6 [&_.animate-shimmer]:from-neutral-200 [&_.animate-shimmer]:via-neutral-100 [&_.animate-shimmer]:to-neutral-200">
        {analytics.isLoading || analytics.isPlaceholderData ? (
          <div role="status" aria-busy="true" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-12">
            <span className="sr-only">Đang tải thống kê AI…</span>
            {[1, 2, 3, 4].map((key) => <Skeleton key={key} className="h-24 rounded-xl xl:col-span-3" />)}
            <Skeleton className="col-span-full h-72 rounded-xl xl:col-span-8" />
            <Skeleton className="col-span-full h-72 rounded-xl xl:col-span-4" />
          </div>
        ) : analytics.isError || !analytics.data ? (
          <ErrorState title="Không thể tải thống kê AI" onRetry={() => analytics.refetch()} retrying={analytics.isFetching} />
        ) : (
          <AiAnalyticsView data={analytics.data} />
        )}

        <Card padding="none" className="overflow-hidden rounded-xl border-neutral-200 shadow-none">
          <h2 className="flex items-center gap-2 px-5 pt-4 text-lg font-semibold leading-[26px] text-neutral-900">
            <span className="grid size-8 place-items-center rounded-lg bg-violet-50 text-primary-600">
              <Sparkle size={20} weight="fill" aria-hidden="true" />
            </span>
            Câu hỏi AI phổ biến
          </h2>
          <p className="px-5 pb-4 pt-1 text-sm leading-[22px] text-neutral-600">Mở một câu hỏi để xem câu trả lời và nguồn trích dẫn. Danh sách này không phụ thuộc vào kỳ đã chọn.</p>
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
