'use client';

import React, { useState } from 'react';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { RevenueLineChart } from '@/components/dashboard/RevenueLineChart';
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

const RANGE_OPTIONS: SegmentedOption<DashboardTimeRange>[] = [
  { value: 'day', label: 'Ngày' },
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
];

function errorMessage(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined;
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState<DashboardTimeRange>('month');
  const summary = useDashboardSummary(range);
  const pipeline = useDashboardPipeline();

  return (
    <div className="space-y-6">
      {summary.isLoading ? (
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
