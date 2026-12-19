'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowClockwise, ArrowUpRight, Check, Info, WarningCircle, X } from '@phosphor-icons/react';
import { PIPELINE_STEP_LABELS, PIPELINE_STEP_ORDER } from '@/lib/pipeline';
import type { PipelineItem } from '@/types/dashboard.types';

const stepStyle = {
  done: { label: 'Đã xong', color: 'bg-success-600', text: 'text-neutral-700' },
  running: { label: 'Đang xử lý', color: 'bg-primary-700', text: 'font-semibold text-primary-800' },
  error: { label: 'Có lỗi', color: 'bg-error-600', text: 'font-semibold text-error-700' },
  pending: { label: 'Chưa hoàn tất', color: 'bg-neutral-300', text: 'text-neutral-600' },
};

function PipelineSteps({ item }: { item: PipelineItem }) {
  const { upload, transcode, stt, vector } = item.stages;
  const states = {
    upload: typeof upload === 'boolean' ? (upload ? 'done' : 'pending') : upload,
    transcode,
    transcribe: stt,
    index: vector,
  } as const;
  const steps = PIPELINE_STEP_ORDER.flatMap(name => {
    const state = states[name];
    return state && state !== 'unknown' ? [{ name, state }] : [];
  });
  if (steps.length < 2) return null;

  return (
    <ol aria-label="Các bước xử lý video" className="flex pt-1 text-xs leading-[18px]">
      {steps.map(({ name, state }, index) => {
        const style = stepStyle[state];
        return (
          <li key={name} className="relative flex min-w-0 flex-1 flex-col items-center gap-1">
            {index > 0 && (
              <span aria-hidden="true" className={`absolute right-1/2 top-2 h-1 w-full -translate-y-1/2 rounded-full ${style.color}`} />
            )}
            <span aria-hidden="true" className={`relative z-10 grid size-4 place-items-center rounded-full text-white ${style.color} ${state === 'running' ? 'ring-4 ring-primary-100' : ''}`}>
              {state === 'done' && <Check size={12} weight="bold" />}
              {state === 'error' && <X size={12} weight="bold" />}
              {state === 'running' && <span className="size-2 rounded-full bg-white" />}
            </span>
            <span className={`text-center ${style.text}`}>
              {PIPELINE_STEP_LABELS[name]}<span className="sr-only">, {style.label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function PipelineStatusWidget({ items }: { items: PipelineItem[] }) {
  return (
    <div className="flex flex-col rounded-xl border border-neutral-200 bg-white px-4 sm:px-5">
      <div className="space-y-1 border-b border-neutral-200 py-3 sm:pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold leading-[26px] text-neutral-900">Tiến trình Video AI</h2>
          <Link
            href="/videos"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline"
          >
            Kho video <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <p className="text-xs leading-[18px] text-neutral-600">Trạng thái hiện tại, không lọc theo kỳ.</p>
      </div>
      {items.length === 0 && (
        <p className="grid flex-1 place-items-center py-8 text-center text-sm leading-[22px] text-neutral-600">Chưa có video nào trong pipeline.</p>
      )}
      <ul className="divide-y divide-neutral-200">
        {items.map((item) => {
          const isError = item.status === 'error';
          const isCompleted = item.status === 'completed';
          const summaryOnly = item.status === 'processing' && item.hasStepDetails === false;
          const lessonNumberMatch = item.lessonName.match(/^(\d+)\./);
          const lessonNumber = lessonNumberMatch ? `Bài ${lessonNumberMatch[1]}` : null;
          const cleanedTitle = item.lessonName.replace(/^\d+\.\s*/, '');

          return (
            <li key={item.id} className="space-y-1 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 break-words text-sm font-semibold leading-[22px] text-neutral-900">
                  {lessonNumber && <span className="mr-2 text-primary-800">{lessonNumber}</span>}
                  {cleanedTitle}
                </p>
                {summaryOnly && (
                  <span className="rounded-full bg-primary-100 px-2 py-1 text-xs font-medium leading-[18px] text-primary-800">
                    {item.stageName}
                  </span>
                )}
              </div>
              {item.fileName && (
                <p className="truncate font-mono text-[13px] leading-5 text-neutral-600" title={item.fileName}>
                  {item.fileName}
                </p>
              )}
              {summaryOnly ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-100 px-3 py-2 text-xs leading-[18px]">
                  <span className="flex items-center gap-2 text-neutral-700">
                    <Info size={16} className="shrink-0" aria-hidden="true" />
                    Không có dữ liệu từng bước.
                  </span>
                  {item.id && (
                    <Link
                      href={`/videos/pipeline?videoId=${encodeURIComponent(item.id)}`}
                      prefetch={false}
                      className="inline-flex min-h-6 items-center gap-1 rounded font-semibold text-primary-800 hover:underline focus-visible:outline-primary-700"
                    >
                      Kiểm tra video<span className="sr-only"> {item.lessonName}</span>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-xs font-medium leading-[18px]">
                  <span className={`flex min-w-0 items-center gap-1 ${isError ? 'text-error-700' : isCompleted ? 'text-success-700' : 'text-primary-700'}`}>
                    {isError && <WarningCircle size={16} className="shrink-0" aria-label="Lỗi" />}
                    <span className="break-words">{item.stageName}</span>
                  </span>
                  {isError ? (
                    <Link href="/videos" className="flex shrink-0 items-center gap-1 rounded-lg bg-error-100 px-3 py-2 text-error-700 hover:underline">
                      <ArrowClockwise size={16} aria-hidden="true" /> Thử lại
                    </Link>
                  ) : item.progressPercent != null && (
                    <span className="font-semibold tabular-nums text-neutral-700">
                      {item.progressPercent}%
                    </span>
                  )}
                </div>
              )}
              {item.hasStepDetails !== false && <PipelineSteps item={item} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
