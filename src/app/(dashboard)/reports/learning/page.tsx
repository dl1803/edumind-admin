'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { ReportTabs } from '@/components/reports/ReportTabs';
import { ErrorState } from '@/components/ui/ErrorState';
import { SelectDropdown } from '@/components/ui/SelectDropdown';
import { Skeleton } from '@/components/ui/Skeleton';
import { TopBarContent } from '@/context/TopBarContext';
import { useLearningAnalytics } from '@/hooks/useReports';
import { mapLearningAnalytics } from '@/services/report.service';
import { getMockLearningReport, reportCourses, type ReportPeriod } from '@/services/mock/report.mock';

const LearningAnalyticsView = dynamic(
  () => import('@/components/reports/LearningAnalyticsView').then((m) => m.LearningAnalyticsView),
  { ssr: false, loading: () => <Skeleton className="h-80 w-full" /> }
);

const REPORT_MOCK_ENABLED = (process.env.NEXT_PUBLIC_USE_MOCK_REPORTS ?? process.env.NEXT_PUBLIC_USE_MOCK) === 'true';
const periods = [
  { value: '30d', label: '30 ngày gần nhất' },
  { value: '7d', label: '7 ngày gần đây' },
  { value: 'all', label: 'Toàn thời gian' },
];
const dropdownStyle = [
  '!h-10 !rounded-lg !border-[1.5px] !border-neutral-200/80 !bg-white !px-4 !text-sm !font-normal !leading-[22px] !text-neutral-950',
  'hover:!border-primary-300 focus:!border-2 focus:!border-primary-600 focus:!ring-[3px] focus:!ring-primary-700/15',
  '[&>svg]:size-5 [&>svg]:text-neutral-500 aria-expanded:[&>svg]:text-primary-600',
].join(' ');
const menuStyle = [
  '!mt-2 !p-2 [&_[role=option]]:text-sm [&_[role=option]]:font-medium [&_[role=option]]:leading-[22px]',
  '[&_[role=option]:hover]:text-primary-700 [&_[aria-selected=true]]:text-primary-700 [&_svg]:size-5',
].join(' ');

interface FilterProps {
  preset: ReportPeriod;
  onChange: (value: ReportPeriod) => void;
}

function ReportHeader({ preset, onChange, children }: FilterProps & { children?: React.ReactNode }) {
  return (
    <TopBarContent
      breadcrumb={
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 whitespace-nowrap text-xs font-medium leading-[18px] tracking-[0.02em] text-neutral-500">
          <span className="hidden xl:inline">Báo cáo</span>
          <span aria-hidden="true" className="hidden text-neutral-300 xl:inline">/</span>
          <h1 className="text-xl font-semibold leading-7 tracking-normal text-neutral-900">Phân tích hành vi</h1>
        </nav>
      }
      actions={
        <>
          {children}
          <SelectDropdown
            title="Khoảng thời gian"
            options={periods}
            value={preset}
            onChange={(value) => onChange(value as ReportPeriod)}
            className={`${dropdownStyle} w-[11.5rem] lg:w-48`}
            dropdownClassName={menuStyle}
          />
        </>
      }
    />
  );
}

function PreviewReport({ preset, onChange }: FilterProps) {
  const [course, setCourse] = useState('all');
  const data = useMemo(() => mapLearningAnalytics(getMockLearningReport(course, preset)), [course, preset]);

  return (
    <>
      <ReportHeader preset={preset} onChange={onChange}>
        <div className="w-44 xl:w-72 min-[1440px]:w-96">
          <SelectDropdown
            title="Khóa học"
            fullWidth
            options={reportCourses}
            value={course}
            onChange={setCourse}
            className={dropdownStyle}
            dropdownClassName={`${menuStyle} !w-max !max-w-sm`}
          />
        </div>
      </ReportHeader>
      <LearningAnalyticsView key={`${course}:${preset}`} data={data} isCourseFiltered={course !== 'all'} />
    </>
  );
}

function LiveReport({ preset, onChange }: FilterProps) {
  const query = useLearningAnalytics(preset);

  return (
    <>
      <ReportHeader preset={preset} onChange={onChange} />
      {query.isLoading || query.isPlaceholderData ? (
        <div role="status" aria-busy="true" className="grid grid-cols-1 gap-6 xl:grid-cols-12 [&>div]:from-neutral-200 [&>div]:via-neutral-100 [&>div]:to-neutral-200">
          <span className="sr-only">Đang tải phân tích học tập…</span>
          <Skeleton className="col-span-full h-80 rounded-2xl xl:col-span-7" />
          <Skeleton className="col-span-full h-80 rounded-2xl xl:col-span-5" />
          <Skeleton className="col-span-full h-80 rounded-2xl" />
          <Skeleton className="col-span-full h-80 rounded-2xl" />
        </div>
      ) : query.isError || !query.data ? (
        <ErrorState
          title="Không thể tải phân tích học tập"
          message="Dữ liệu tạm thời chưa khả dụng. Vui lòng thử lại sau."
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      ) : <LearningAnalyticsView data={query.data} />}
    </>
  );
}

export default function LearningAnalyticsPage() {
  const [preset, setPreset] = useState<ReportPeriod>('30d');
  const Report = REPORT_MOCK_ENABLED ? PreviewReport : LiveReport;

  return (
    <div className="min-w-0">
      <div className="-mx-[var(--page-pad)] -mt-[var(--page-pad)] mb-[var(--page-pad)]"><ReportTabs /></div>
      <Report preset={preset} onChange={setPreset} />
    </div>
  );
}
