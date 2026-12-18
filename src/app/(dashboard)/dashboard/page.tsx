'use client';

import dynamic from 'next/dynamic';
import React, { useState } from 'react';
import { isAxiosError } from 'axios';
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

  return (
    <div className="space-y-6">
      {summary.isLoading || summary.isPlaceholderData ? (
        <>
          <DashboardKpiSkeleton />
          <DashboardChartSkeleton />
        </>
      ) : summary.isError || !summary.data ? (
        <ErrorState
          title="Không thể tải số liệu tổng quan"
          message={errorMessage(summary.error)}
          onRetry={() => summary.refetch()}
          retrying={summary.isFetching}
          className="min-h-[320px]"
        />
      ) : (
        <>
          <section aria-label="KPI Thống kê">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {summary.data.kpis.map((stat) => (
                <KpiCard key={stat.key} stat={stat} />
              ))}
            </div>
          </section>
          <section aria-label="Biểu đồ xu hướng">
            <RevenueLineChart
              data={summary.data.revenueTrend.data}
              averagePerDay={summary.data.revenueTrend.averagePerDay}
              title="Xu hướng doanh thu"
              subtitle="Dữ liệu ghi nhận từ cổng thanh toán trực tuyến PayOS"
              emptyMessage="Chưa có dữ liệu doanh thu trong kỳ này."
              actions={
                <SegmentedControl
                  ariaLabel="Chọn kỳ thống kê"
                  options={RANGE_OPTIONS}
                  value={range}
                  onChange={setRange}
                />
              }
            />
          </section>
        </>
      )}

      <section aria-label="Tiến trình Video AI">
        {pipeline.isLoading ? (
          <DashboardPipelineSkeleton />
        ) : pipeline.isError || !pipeline.data ? (
          <ErrorState
            title="Không thể tải tiến trình video"
            message={errorMessage(pipeline.error)}
            onRetry={() => pipeline.refetch()}
            retrying={pipeline.isFetching}
          />
        ) : (
          <PipelineStatusWidget items={pipeline.data} />
        )}
      </section>
    </div>
  );
}
