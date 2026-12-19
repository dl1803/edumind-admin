'use client';

import dynamic from 'next/dynamic';
import React, { useState } from 'react';
import { isAxiosError } from 'axios';
import { PageHeader } from '@/components/layout/PageHeader';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { PipelineStatusWidget } from '@/components/dashboard/PipelineStatusWidget';
import {
  DashboardChartSkeleton,
  DashboardKpiSkeleton,
  DashboardPipelineSkeleton,
} from '@/components/dashboard/DashboardSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { SegmentedControl, type SegmentedOption } from '@/components/ui/SegmentedControl';
import { useDashboardPipeline, useDashboardSummary } from '@/hooks/useDashboard';
import type { DashboardTimeRange } from '@/types/dashboard.types';

const RevenueLineChart = dynamic(
  () => import('@/components/dashboard/RevenueLineChart').then((m) => m.RevenueLineChart),
  { ssr: false, loading: () => <DashboardChartSkeleton /> }
);

const RANGE_OPTIONS: SegmentedOption<DashboardTimeRange>[] = [
  { value: 'day', label: 'Ngày' },
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
];

function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'Không kết nối được với máy chủ. Hãy kiểm tra kết nối mạng và thử lại.';
    if (error.response.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    if (error.response.status === 403) return 'Bạn không có quyền xem nội dung này.';
  }
  return 'Dữ liệu tạm thời chưa khả dụng. Vui lòng thử lại sau.';
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState<DashboardTimeRange>('month');
  const summary = useDashboardSummary(range);
  const pipeline = useDashboardPipeline();

  const loading = summary.isLoading || summary.isPlaceholderData;

  const errorStyle = 'min-h-80 rounded-xl border-neutral-200 [&_p]:text-neutral-600 [&_button]:h-10 [&_button]:bg-none [&_button]:bg-primary-700 [&_button:hover]:bg-primary-800 [&_button]:shadow-none';

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Tổng quan"
        description="Thống kê hoạt động của EduMind trong kỳ đã chọn."
        actions={
          <div className="[&_[role=group]]:text-sm [&_[role=group]]:leading-5 [&_[role=group]]:tracking-normal [&_button]:h-8 [&_button]:px-4 [&_button[aria-pressed=true]]:bg-none [&_button[aria-pressed=true]]:bg-white [&_button[aria-pressed=true]]:text-primary-700">
            <SegmentedControl
              ariaLabel="Chọn kỳ thống kê"
              options={RANGE_OPTIONS}
              value={range}
              onChange={setRange}
            />
          </div>
        }
      />

      {loading ? (
        <DashboardKpiSkeleton />
      ) : !summary.isError && summary.data && (
        <section aria-label="KPI Thống kê" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(272px,1fr)_repeat(3,minmax(0,1fr))]">
          {summary.data.kpis.map((stat) => (
            <KpiCard key={stat.key} stat={stat} />
          ))}
        </section>
      )}

      <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(352px,1fr)]">
        <section aria-label="Biểu đồ xu hướng" className="min-w-0">
          {loading ? (
            <DashboardChartSkeleton />
          ) : summary.isError || !summary.data ? (
            <ErrorState
              title="Không thể tải số liệu tổng quan"
              message={errorMessage(summary.error)}
              onRetry={() => summary.refetch()}
              retrying={summary.isFetching}
              className={errorStyle}
            />
          ) : (
            <RevenueLineChart
              data={summary.data.revenueTrend.data}
              averagePerDay={summary.data.revenueTrend.averagePerDay}
              title="Xu hướng doanh thu"
              subtitle="Dữ liệu ghi nhận từ cổng thanh toán trực tuyến PayOS"
              emptyMessage="Chưa có dữ liệu doanh thu trong kỳ này."
            />
          )}
        </section>

        <section aria-label="Tiến trình Video AI" className="min-w-0">
          {pipeline.isLoading ? (
            <DashboardPipelineSkeleton />
          ) : pipeline.isError || !pipeline.data ? (
            <ErrorState
              title="Không thể tải tiến trình video"
              message={errorMessage(pipeline.error)}
              onRetry={() => pipeline.refetch()}
              retrying={pipeline.isFetching}
              className={errorStyle}
            />
          ) : (
            <PipelineStatusWidget items={pipeline.data} />
          )}
        </section>
      </div>
    </div>
  );
}
