'use client';

import styles from './TopQuestionsTable.module.css';
import { Fragment, useId, useState } from 'react';
import { CaretDown, CaretRight, Sparkle, ThumbsDown, ThumbsUp } from '@phosphor-icons/react';
import { formatDateTime, formatNumber } from '@/lib/utils';
import type { TopAiQuestion } from '@/types/report.types';

const MAX_ROWS = 10;

function formatSeconds(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function TopQuestionsTable({ items }: { items: TopAiQuestion[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const tableId = useId();
  const rows = items.slice(0, MAX_ROWS);

  if (!rows.length) {
    return <p className="py-8 text-center text-sm leading-[22px] text-neutral-500">Chưa có câu hỏi AI nào được ghi nhận.</p>;
  }

  return (
    <div className="min-w-0 [container-type:inline-size]">
      <table aria-label="Câu hỏi AI phổ biến" className={`${styles.questions} w-full table-fixed text-center text-sm leading-[22px] text-neutral-900`}>
        <thead className="bg-neutral-50 text-sm font-semibold leading-[22px] text-neutral-700 [&_th]:h-12 [&_th]:px-2">
          <tr>
            <th scope="col" className="w-12"><span className="sr-only">Chi tiết</span></th>
            <th scope="col" className="text-left">Câu hỏi</th>
            <th scope="col" className="w-[22%] text-left">Bài giảng</th>
            <th scope="col" className="w-20 lg:w-24">Số lần hỏi</th>
            <th scope="col" className="w-12 lg:w-16">
              <ThumbsUp size={20} className="mx-auto text-success-600" aria-hidden="true" />
              <span className="sr-only">Hữu ích</span>
            </th>
            <th scope="col" className="w-12 lg:w-16">
              <ThumbsDown size={20} className="mx-auto text-error-600" aria-hidden="true" />
              <span className="sr-only">Chưa hữu ích</span>
            </th>
            <th scope="col" className="w-36">Hỏi lần đầu</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const key = row.id || String(index);
            const isOpen = expandedId === key;
            const detailId = `${tableId}-question-${index}`;
            return (
              <Fragment key={key}>
                <tr
                  className="h-[52px] cursor-pointer border-t border-neutral-100 tabular-nums transition-colors hover:bg-primary-50/40 aria-expanded:bg-violet-50 [&_td]:px-2"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen ? null : key)}
                >
                  <td>
                    <button type="button" aria-expanded={isOpen} aria-controls={isOpen ? detailId : undefined}
                      aria-label={`${isOpen ? 'Thu gọn' : 'Xem chi tiết'} câu hỏi ${index + 1}`}
                      className="grid size-8 place-items-center rounded-lg text-primary-700 hover:bg-primary-100 focus-visible:outline-primary-600">
                      {isOpen ? <CaretDown size={20} /> : <CaretRight size={20} />}
                    </button>
                  </td>
                  <td className="py-3 text-left [overflow-wrap:anywhere]" title={row.question}>{row.question || '—'}</td>
                  <td className="py-3 text-left [overflow-wrap:anywhere]" title={row.lessonTitle}>{row.lessonTitle || '—'}</td>
                  <td className="font-medium text-primary-700">{formatNumber(row.askCount)}<span className={styles.caption}> lượt hỏi</span></td>
                  <td><span className={styles.caption}>Hữu ích </span>{formatNumber(row.thumbsUp)}</td>
                  <td><span className={styles.caption}>Chưa hữu ích </span>{formatNumber(row.thumbsDown)}</td>
                  <td className="text-xs tabular-nums"><span className={styles.caption}>Hỏi lần đầu </span>{formatDateTime(row.createdAt)}</td>
                </tr>
                {isOpen && (
                  <tr id={detailId} className="bg-violet-50 text-left">
                    <td colSpan={7} className="px-3 pb-4 pt-2 sm:px-5 [overflow-wrap:anywhere]">
                      <div className="space-y-4 rounded-xl border border-primary-100 bg-white p-4 motion-safe:animate-fade-in">
                        <div>
                          <p className="font-medium text-neutral-700">{row.lessonTitle}</p>
                          <p className="mt-1 whitespace-pre-wrap text-base font-semibold leading-6">{row.question || '—'}</p>
                        </div>
                        <div>
                          <p className="flex items-center gap-2 font-medium text-primary-700">
                            <Sparkle weight="fill" size={20} aria-hidden="true" />
                            Câu trả lời của AI
                          </p>
                          <p className="mt-2 whitespace-pre-wrap">{row.answer || '—'}</p>
                        </div>
                        {row.sources.length > 0 && (
                          <ul aria-label="Nguồn trích dẫn" className="space-y-2">
                            {row.sources.map((source, sourceIndex) => (
                              <li key={sourceIndex} className="flex flex-col items-start gap-2 rounded-r-lg border-l-4 sm:flex-row border-primary-700 bg-primary-50/60 p-3">
                                <span className="shrink-0 font-mono text-xs font-bold leading-[18px] tracking-[0.01em] text-primary-700">
                                  {formatSeconds(source.startTime)} – {formatSeconds(source.endTime)}
                                </span>
                                <q className="italic text-neutral-700">{source.text}</q>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
