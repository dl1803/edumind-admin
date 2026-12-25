'use client';

import { useEffect } from 'react';
import { SettingsForm } from '@/components/settings/SettingsForm';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { PageHeader } from '@/components/layout/PageHeader';
import { useSystemSettings } from '@/hooks/useSettings';
import { toast } from '@/hooks/useToast';
import { parseSettingsApiError } from '@/services/settings.service';

export default function SettingsPage() {
  const query = useSystemSettings();
  const forbidden = parseSettingsApiError(query.error).status === 403;

  useEffect(() => {
    if (forbidden) toast.error('Bạn không có quyền thực hiện');
  }, [forbidden, query.errorUpdatedAt]);

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader title="Cài đặt hệ thống" description="Quản lý trợ giảng AI, thanh toán và lưu trữ video." />
      {query.isLoading ? (
        <div role="status" aria-busy="true" className="space-y-6">
          <span className="sr-only">Đang tải cài đặt hệ thống…</span>
          {[1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-48 rounded-xl from-neutral-200 via-neutral-100 to-neutral-200" />
          ))}
        </div>
      ) : forbidden || !query.data ? (
        <ErrorState
          className="rounded-xl [&_button]:h-11 [&_button]:py-0 [&_h2]:text-xl [&_h2]:leading-7"
          title="Không thể tải cài đặt hệ thống"
          message={forbidden ? 'Bạn không có quyền thực hiện' : 'Vui lòng thử lại sau.'}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <>
          {query.isError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warning-100 p-4 text-sm text-warning-700">
              <span>Chưa đọc được cấu hình mới nhất. Bản nháp vẫn được giữ trên trang.</span>
              <button type="button" disabled={query.isFetching} className="font-semibold underline" onClick={() => query.refetch()}>Tải lại cấu hình</button>
            </div>
          )}
          <SettingsForm settings={query.data} readFailed={query.isError} />
        </>
      )}
    </div>
  );
}
