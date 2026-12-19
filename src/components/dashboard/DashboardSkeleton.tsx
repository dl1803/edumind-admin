import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export function DashboardKpiSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(272px,1fr)_repeat(3,minmax(0,1fr))]" role="status" aria-label="Đang tải thống kê" aria-busy="true">
      {[1, 2, 3, 4].map((key) => (
        <div key={key} className="space-y-2 rounded-xl border border-neutral-200 bg-white p-4 2xl:p-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="size-10 rounded-xl" />
          </div>
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-6 w-32" />
        </div>
      ))}
    </div>
  );
}

export function DashboardChartSkeleton() {
  return (
    <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5" role="status" aria-label="Đang tải biểu đồ" aria-busy="true">
      <Skeleton className="h-6 w-48 max-w-full" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-56 w-full sm:h-72" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}

export function DashboardPipelineSkeleton() {
  return (
    <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white px-4 sm:px-5" role="status" aria-label="Đang tải tiến trình video" aria-busy="true">
      <div className="space-y-2 py-4">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      {[1, 2, 3, 4].map((key) => (
        <div key={key} className="space-y-3 py-4">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-8 w-full" />
        </div>
      ))}
    </div>
  );
}
