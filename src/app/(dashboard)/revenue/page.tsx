'use client';

import dynamic from 'next/dynamic';
import React, { useEffect, useId, useRef, useState } from 'react';
import { CalendarBlank, CaretDown, CaretLeft, CaretRight, Info } from '@phosphor-icons/react';
import { isAxiosError } from 'axios';
import {
  addDays, addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format,
  isSameDay, isSameMonth, isToday, isValid, parse, parseISO, startOfMonth, startOfWeek,
} from 'date-fns';
import { DashboardChartSkeleton } from '@/components/dashboard/DashboardSkeleton';
import { RevenueSummaryCards } from '@/components/revenue/RevenueSummaryCards';
import { TransactionsTable } from '@/components/revenue/TransactionsTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { PageHeader } from '@/components/layout/PageHeader';
import { useRevenueChart, useRevenueSummary, useRevenueTransactions } from '@/hooks/useRevenue';
import { resolveDateRange } from '@/lib/dateRange';
import { cn } from '@/lib/utils';
import type { RevenueRange } from '@/types/revenue.types';

const RevenueLineChart = dynamic(
  () => import('@/components/dashboard/RevenueLineChart').then((m) => m.RevenueLineChart),
  { ssr: false, loading: () => <DashboardChartSkeleton /> }
);

const DEFAULT_PAGE_SIZE = 10;

function initialRange(): RevenueRange {
  const { dateFrom = '', dateTo = '' } = resolveDateRange('30d');
  return { dateFrom, dateTo };
}

function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'Không kết nối được với máy chủ. Hãy kiểm tra kết nối mạng và thử lại.';
    if (error.response.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    if (error.response.status === 403) return 'Bạn không có quyền xem báo cáo này.';
  }
  return 'Dữ liệu tạm thời chưa khả dụng. Vui lòng thử lại sau.';
}

interface RevenueDateFieldProps {
  label: string;
  value: string;
  min?: string;
  max?: string;
  rangeInvalid: boolean;
  onChange: (value: string) => void;
}

function RevenueDateField({ label, value, min, max, rangeInvalid, onChange }: RevenueDateFieldProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const activeDay = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => value ? format(parseISO(value), 'dd/MM/yyyy') : '');
  const [cursor, setCursor] = useState(() => value ? parseISO(value) : new Date());
  const [editing, setEditing] = useState(false);
  const invalidDate = !editing && !open && !!text && !value;
  const invalid = invalidDate || rangeInvalid;

  useEffect(() => {
    if (value) setText(format(parseISO(value), 'dd/MM/yyyy'));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  function focusDate(day: string) {
    setCursor(parseISO(min && day < min ? min : max && day > max ? max : day));
  }

  function showCalendar() {
    focusDate(value || format(new Date(), 'yyyy-MM-dd'));
    setOpen(true);
  }

  function typeDate(input: string) {
    setOpen(false);
    setText(input);
    const date = parse(input, 'dd/MM/yyyy', new Date());
    if (isValid(date) && format(date, 'dd/MM/yyyy') === input) {
      setCursor(date);
      onChange(format(date, 'yyyy-MM-dd'));
    } else {
      onChange('');
    }
  }

  function selectDate(date: Date | null) {
    setText(date ? format(date, 'dd/MM/yyyy') : '');
    onChange(date ? format(date, 'yyyy-MM-dd') : '');
    setOpen(false);
    toggle.current?.focus();
  }

  function outOfRange(day: string) {
    return Boolean((min && day < min) || (max && day > max));
  }

  function moveDay(event: React.KeyboardEvent) {
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    const next = addDays(cursor, offset);
    if (outOfRange(format(next, 'yyyy-MM-dd'))) return;
    setCursor(next);
    requestAnimationFrame(() => activeDay.current?.focus());
  }

  const days = open ? eachDayOfInterval({
    start: startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }),
  }) : [];

  return (
    <div
      ref={root}
      className="relative flex min-w-0 flex-col gap-1"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <label htmlFor={id} className={cn(
        'whitespace-nowrap text-xs font-medium leading-[18px] tracking-[0.02em]',
        invalid ? 'text-error-700' : open ? 'text-primary-700' : 'text-neutral-700'
      )}>
        {label}
      </label>
      <div className={cn(
        'flex h-10 w-full items-center rounded-lg border bg-white transition-colors focus-within:ring-2 sm:w-44',
        invalid ? 'border-error-600 ring-error-100' : open
          ? 'border-primary-600 ring-2 ring-primary-500/20'
          : 'border-neutral-200/80 hover:border-primary-300 focus-within:border-primary-600 focus-within:ring-primary-500/20'
      )}>
        <label htmlFor={id} aria-hidden="true" onClick={showCalendar} className="hidden cursor-pointer pl-3 pr-2 xl:block">
          <CalendarBlank size={20} className={cn(invalid ? 'text-error-600' : open ? 'text-primary-600' : 'text-neutral-500')} />
        </label>
        <input
          id={id}
          role="combobox"
          value={text}
          placeholder="dd/mm/yyyy"
          maxLength={10}
          className="min-w-0 flex-1 bg-transparent pl-3 text-sm leading-[22px] tabular-nums text-neutral-950 outline-none placeholder:text-neutral-400 xl:pl-0"
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
          onClick={showCalendar}
          onChange={(event) => typeDate(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              showCalendar();
              requestAnimationFrame(() => activeDay.current?.focus());
            }
            if (event.key === 'Enter') {
              setOpen(false);
              event.currentTarget.blur();
            }
          }}
          aria-invalid={invalid}
          aria-describedby={invalidDate ? id + '-error' : rangeInvalid ? 'revenue-range-error' : undefined}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? id + '-calendar' : undefined}
        />
        <button
          ref={toggle}
          type="button"
          aria-label={`Chọn ${label.toLowerCase()}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? id + '-calendar' : undefined}
          className="flex h-10 w-9 items-center justify-center rounded-lg text-neutral-500 hover:text-primary-700"
          onClick={() => open ? setOpen(false) : showCalendar()}
        >
          <CaretDown size={16} weight="bold" className={cn('transition-transform', open && 'rotate-180 text-primary-600')} />
        </button>
      </div>
      {invalidDate && (
        <p id={id + '-error'} role="alert" className="text-xs leading-[18px] text-error-700">
          Nhập ngày hợp lệ (dd/mm/yyyy).
        </p>
      )}
      {open && (
        <div
          id={id + '-calendar'}
          role="dialog"
          aria-label={`Lịch ${label.toLowerCase()}`}
          className={cn(
            'absolute top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-purple-100 bg-white p-4 shadow-lg shadow-purple-950/10',
            min !== undefined ? 'right-0' : 'left-0'
          )}
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              aria-label="Tháng trước"
              disabled={!!min && isSameMonth(cursor, parseISO(min))}
              onClick={() => focusDate(format(addMonths(cursor, -1), 'yyyy-MM-dd'))}
              className="rounded-lg p-2 text-neutral-600 enabled:hover:bg-primary-50 enabled:hover:text-primary-700 disabled:text-neutral-300"
            >
              <CaretLeft size={20} />
            </button>
            <span aria-live="polite" className="text-base font-semibold leading-6 text-neutral-900">
              Tháng {format(cursor, 'M, yyyy')}
            </span>
            <button
              type="button"
              aria-label="Tháng sau"
              disabled={!!max && isSameMonth(cursor, parseISO(max))}
              onClick={() => focusDate(format(addMonths(cursor, 1), 'yyyy-MM-dd'))}
              className="rounded-lg p-2 text-neutral-600 enabled:hover:bg-primary-50 enabled:hover:text-primary-700 disabled:text-neutral-300"
            >
              <CaretRight size={20} />
            </button>
          </div>
          <div className="grid grid-cols-7 justify-items-center gap-y-1" onKeyDown={moveDay}>
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => (
              <span key={day} className="py-1 text-xs font-medium leading-[18px] text-neutral-500">{day}</span>
            ))}
            {days.map((date) => {
              const day = format(date, 'yyyy-MM-dd');
              const selected = day === value;
              const focused = isSameDay(date, cursor);
              return (
                <button
                  type="button"
                  key={day}
                  ref={focused ? activeDay : undefined}
                  tabIndex={focused ? 0 : -1}
                  aria-label={format(date, 'dd/MM/yyyy')}
                  aria-pressed={selected}
                  aria-current={isToday(date) ? 'date' : undefined}
                  disabled={outOfRange(day)}
                  onClick={() => selectDate(date)}
                  className={cn(
                    'h-9 w-9 rounded-lg text-sm font-medium leading-[22px] tabular-nums transition-colors focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:text-neutral-300',
                    selected ? 'bg-primary-700 text-white' : [
                      'enabled:hover:bg-primary-50 enabled:hover:text-primary-700',
                      isSameMonth(date, cursor) ? 'text-neutral-800' : 'text-neutral-400',
                      isToday(date) && 'bg-primary-50 text-primary-700 ring-1 ring-inset ring-primary-200',
                    ]
                  )}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex justify-between border-t border-neutral-100 pt-2 text-sm font-medium leading-[22px]">
            <button type="button" onClick={() => selectDate(null)} className="rounded-lg px-3 py-2 text-neutral-600 hover:bg-neutral-100">
              Xóa
            </button>
            <button type="button" onClick={() => selectDate(new Date())} disabled={outOfRange(format(new Date(), 'yyyy-MM-dd'))}
              className="rounded-lg px-3 py-2 text-primary-700 enabled:hover:bg-primary-50 disabled:text-neutral-400">
              Hôm nay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RevenuePage() {
  const [range, setRange] = useState<RevenueRange>(initialRange);
  const [draft, setDraft] = useState(range);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const isRangeInvalid = Boolean(draft.dateFrom && draft.dateTo && draft.dateFrom > draft.dateTo);

  const updateDraft = (patch: Partial<RevenueRange>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (next.dateFrom && next.dateTo && next.dateFrom <= next.dateTo) {
      setRange(next);
      setPage(1);
    }
  };

  const summary = useRevenueSummary(range);
  const chart = useRevenueChart(range);
  const transactions = useRevenueTransactions({ ...range, page, pageSize });

  return (
    <div className="flex min-w-0 flex-col gap-6 [&_[role=alert]_button]:h-11 [&_[role=alert]_button]:py-2">
      <PageHeader
        title="Doanh thu và giao dịch"
        description="Theo dõi doanh thu và tình trạng thanh toán theo khoảng ngày."
        actions={
          <div role="group" aria-label="Khoảng thời gian báo cáo" className="grid min-w-0 grid-cols-2 items-start gap-x-3 gap-y-1">
            <RevenueDateField
              label="Từ ngày"
              value={draft.dateFrom}
              max={draft.dateTo}
              rangeInvalid={isRangeInvalid}
              onChange={(dateFrom) => updateDraft({ dateFrom })}
            />
            <RevenueDateField
              label="Đến ngày"
              value={draft.dateTo}
              min={draft.dateFrom}
              rangeInvalid={isRangeInvalid}
              onChange={(dateTo) => updateDraft({ dateTo })}
            />
            {isRangeInvalid && (
              <p id="revenue-range-error" role="alert" className="col-span-full text-sm leading-[22px] text-error-700">
                Ngày bắt đầu không được sau ngày kết thúc.
              </p>
            )}
          </div>
        }
      />

      {(!draft.dateFrom || !draft.dateTo || isRangeInvalid) && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary-100 bg-white px-4 py-3 text-sm leading-[22px] text-neutral-700">
          <Info aria-hidden="true" size={20} className="text-primary-700" />
          <p role="status" className="min-w-0 flex-1">
            Báo cáo vẫn áp dụng khoảng <strong className="font-semibold tabular-nums">
              {format(parseISO(range.dateFrom), 'dd/MM/yyyy')} – {format(parseISO(range.dateTo), 'dd/MM/yyyy')}
            </strong>. Chọn đủ hai ngày hợp lệ để cập nhật.
          </p>
          <button
            type="button"
            onClick={() => setDraft(range)}
            className="rounded-lg bg-primary-50 px-3 py-2 font-medium text-primary-700 max-sm:w-full hover:bg-primary-100 focus-visible:outline-primary-600"
          >
            Khôi phục khoảng ngày
          </button>
        </div>
      )}

      {summary.isLoading || summary.isPlaceholderData ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : summary.isError || !summary.data ? (
        <ErrorState
          title="Không thể tải tổng hợp doanh thu"
          message={errorMessage(summary.error)}
          onRetry={() => summary.refetch()}
          retrying={summary.isFetching}
        />
      ) : (
        <section aria-label="Tổng hợp doanh thu">
          <RevenueSummaryCards summary={summary.data} />
        </section>
      )}

      {chart.isLoading || chart.isPlaceholderData ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : chart.isError || !chart.data ? (
        <ErrorState
          title="Không thể tải biểu đồ doanh thu"
          message={errorMessage(chart.error)}
          onRetry={() => chart.refetch()}
          retrying={chart.isFetching}
        />
      ) : (
        <section aria-label="Biến động doanh thu">
          <RevenueLineChart
            data={chart.data}
            variant="revenue"
            subtitle={`Từ ${format(parseISO(range.dateFrom), 'dd/MM/yyyy')} đến ${format(parseISO(range.dateTo), 'dd/MM/yyyy')}`}
            title="Biến động doanh thu"
            emptyMessage="Chưa có giao dịch phát sinh trong khoảng thời gian này."
          />
        </section>
      )}

      {transactions.isError ? (
        <ErrorState
          title="Không thể tải danh sách giao dịch"
          message={errorMessage(transactions.error)}
          onRetry={() => transactions.refetch()}
          retrying={transactions.isFetching}
        />
      ) : (
        <TransactionsTable
          data={transactions.data?.items ?? []}
          isLoading={transactions.isLoading || transactions.isPlaceholderData}
          page={page}
          pageSize={pageSize}
          total={transactions.data?.total ?? 0}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}
