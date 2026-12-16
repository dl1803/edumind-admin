'use client';

import { useEffect } from 'react';
import { SettingsForm } from '@/components/settings/SettingsForm';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { TopBarContent } from '@/context/TopBarContext';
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
    <div className="min-w-0">
      <TopBarContent
        breadcrumb={
          <nav aria-label="Breadcrumb" className="flex items-center gap-2">
            <span className="hidden text-xs font-medium leading-[18px] tracking-[0.02em] text-neutral-500 md:inline">
              Hệ thống
            </span>
            <span aria-hidden="true" className="hidden text-neutral-300 md:inline">/</span>
            <h1 className="text-xl font-semibold leading-7 text-neutral-900">Cài đặt hệ thống</h1>
          </nav>
        }
      />
      {query.isLoading ? (
        <div role="status" aria-busy="true" className="mx-auto max-w-[800px] space-y-6">
          <span className="sr-only">Đang tải cài đặt hệ thống…</span>
          {[1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-48 rounded-xl from-neutral-200 via-neutral-100 to-neutral-200" />
          ))}
        </div>
      ) : query.isError || !query.data ? (
        <ErrorState
          className="mx-auto max-w-[800px] rounded-xl [&_button]:h-11 [&_button]:py-0 [&_h2]:text-xl [&_h2]:leading-7"
          title="Không thể tải cài đặt hệ thống"
          message={forbidden ? 'Bạn không có quyền thực hiện' : 'Vui lòng thử lại sau.'}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <SettingsForm settings={query.data} />
      )}
    </div>
  );
}
