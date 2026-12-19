'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowClockwise, ArrowUpRight, WarningCircle } from '@phosphor-icons/react';
import type { PipelineItem } from '@/types/dashboard.types';

function PipelineSteps({ item }: { item: PipelineItem }) {
  const { upload, stt, vector } = item.stages;
  const completed = item.status === 'completed';
  const failed = item.status === 'error';
  const steps = [
    { label: 'Tải lên', state: completed || upload ? 'done' : 'pending' },
    { label: failed && stt === 'error' ? 'Lỗi phụ đề' : 'Tạo phụ đề', state: completed ? 'done' : stt },
    {
      label: completed ? 'Hoàn tất' : failed ? 'Tạm dừng' : vector === 'running' ? 'Đồng bộ AI' : 'Chờ đồng bộ',
      state: completed ? 'done' : vector,
    },
  ] as const;
  const tones = {
    done: 'bg-success-600',
    running: 'bg-primary-700',
    error: 'bg-error-600',
    pending: 'bg-neutral-300',
  };
  const descriptions = { done: 'Đã xong', running: 'Đang xử lý', error: 'Có lỗi', pending: 'Chưa hoàn tất' };

  return (
    <ol className="flex text-xs leading-[18px] text-neutral-600">
      {steps.map(({ label, state }, index) => (
        <li key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1 first:items-start last:items-end">
          <div aria-hidden="true" className="flex w-full items-center">
            {index > 0 && <span className={`h-1 flex-1 ${tones[state]}`} />}
            <span className={`size-3 rounded-full ${tones[state]}`} />
            {index < steps.length - 1 && <span className={`h-1 flex-1 ${tones[steps[index + 1].state]}`} />}
          </div>
          <span className="text-center">{label}<span className="sr-only">, {descriptions[state]}</span></span>
        </li>
      ))}
    </ol>
  );
}

export function PipelineStatusWidget({ items }: { items: PipelineItem[] }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white px-4 sm:px-5">
      <div className="space-y-1 border-b border-neutral-200 py-4">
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
        <p className="py-8 text-center text-sm leading-[22px] text-neutral-600">Chưa có video nào trong pipeline.</p>
      )}
      <ul className="divide-y divide-neutral-200">
        {items.map((item) => {
          const isError = item.status === 'error';
          const isCompleted = item.status === 'completed';
          const lessonNumberMatch = item.lessonName.match(/^(\d+)\./);
          const lessonNumber = lessonNumberMatch ? `Bài ${lessonNumberMatch[1]}` : null;
          const cleanedTitle = item.lessonName.replace(/^\d+\.\s*/, '');

          return (
            <li key={item.id} className="space-y-3 py-4">
              <div>
                <p className="break-words text-sm font-semibold leading-[22px] text-neutral-900">
                  {lessonNumber && <span className="mr-2 text-primary-800">{lessonNumber}</span>}
                  {cleanedTitle}
                </p>
                {item.fileName && (
                  <p className="mt-1 truncate font-mono text-[13px] leading-5 text-neutral-600" title={item.fileName}>
                    {item.fileName}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 text-xs font-medium leading-[18px]">
                <span className={`flex min-w-0 items-center gap-1 ${isError ? 'text-error-700' : isCompleted ? 'text-success-700' : 'text-primary-700'}`}>
                  {isError && <WarningCircle size={16} className="shrink-0" aria-label="Lỗi" />}
                  <span className="break-words">{item.stageName}</span>
                </span>
                {isError ? (
                  <Link href="/videos" className="flex shrink-0 items-center gap-1 rounded-lg bg-error-100 px-3 py-2 text-error-700 hover:underline">
                    <ArrowClockwise size={16} aria-hidden="true" /> Thử lại
                  </Link>
                ) : (
                  <span className="font-semibold tabular-nums text-neutral-700">
                    {item.progressPercent != null && `${item.progressPercent}%`}
                  </span>
                )}
              </div>
              {item.hasStepDetails !== false && <PipelineSteps item={item} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
