"use client";

import { useEffect, useRef } from "react";
import { Play, SpeakerHigh } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { formatTranscriptTime, splitByKeyword } from "@/lib/transcript";
import { SegmentEditor } from "@/components/transcript/SegmentEditor";
import type { TranscriptSegment } from "@/types/transcript.types";

interface SegmentListProps {
  segments: TranscriptSegment[];
  activeId: string | null;
  keyword: string;
  onSeek: (segment: TranscriptSegment) => void;
  autoScroll?: boolean;
  editable?: boolean;
  lastSegmentId?: string | null;
}

export function SegmentList({
  segments,
  activeId,
  keyword,
  onSeek,
  autoScroll = true,
  editable = false,
  lastSegmentId,
}: SegmentListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  useEffect(() => {
    if (!activeId || !autoScroll) return;
    const row = rowRefs.current.get(activeId);
    const container = listRef.current?.parentElement;
    if (!row || !container) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targetTop = row.offsetTop - container.clientHeight / 2 + row.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [activeId, autoScroll]);

  return (
    <ul ref={listRef} className="divide-y divide-neutral-200">
      {segments.map((segment) => {
        const isActive = segment.id === activeId;
        const startLabel = formatTranscriptTime(segment.startMs);
        const endLabel = formatTranscriptTime(segment.endMs);

        return (
          <li
            key={segment.id}
            ref={(node) => {
              if (node) rowRefs.current.set(segment.id, node);
              else rowRefs.current.delete(segment.id);
            }}
            aria-current={isActive ? "true" : undefined}
            onClick={editable ? undefined : () => onSeek(segment)}
            className={cn(
              "group min-w-0 border-l-4 p-3 transition sm:p-4",
              editable ? "space-y-2" : "grid cursor-pointer select-none items-start gap-2 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-4",
              isActive
                ? "border-primary-700 bg-primary-50"
                : "border-transparent hover:bg-neutral-50"
            )}
          >
            {editable ? (
              <SegmentEditor
                segment={segment}
                isActive={isActive}
                keyword={keyword}
                canMerge={segment.id !== lastSegmentId}
                onSeek={onSeek}
              />
            ) : (
              <>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {isActive ? (
                      <span
                        className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-700 text-white"
                        title="Đoạn hiện tại"
                      >
                        <SpeakerHigh size={12} weight="fill" aria-hidden="true" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSeek(segment);
                        }}
                        aria-label={`Tua video đến ${startLabel}`}
                        className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-700 group-hover:bg-primary-700 group-hover:text-white"
                        title="Nhảy video đến mốc này"
                      >
                        <Play size={10} weight="fill" />
                      </button>
                    )}

                    <span
                      className={cn(
                        "font-mono text-xs leading-[18px] tabular-nums [overflow-wrap:anywhere]",
                        isActive
                          ? "font-semibold text-primary-900"
                          : "font-medium text-primary-700"
                      )}
                    >
                      {startLabel} – {endLabel}
                    </span>

                    {isActive && (
                      <span className="inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold text-primary-700 bg-primary-50 border border-primary-200 uppercase tracking-wide shrink-0">
                        Hiện tại
                      </span>
                    )}

                    {segment.edited && (
                      <span className="inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 uppercase tracking-wide shrink-0">
                        Đã sửa
                      </span>
                    )}
                  </div>
                </div>

                <p
                  className={cn(
                  "min-w-0 whitespace-pre-wrap text-sm leading-[22px] [overflow-wrap:anywhere] sm:pt-1",
                    isActive ? "text-neutral-900 font-medium" : "text-neutral-800"
                  )}
                >
                  {splitByKeyword(segment.text, keyword).map((part, index) =>
                    part.match ? (
                      <mark
                        key={index}
                        className="bg-primary-100 font-semibold text-primary-900 underline decoration-primary-600 underline-offset-2"
                      >
                        {part.text}
                      </mark>
                    ) : (
                      <span key={index}>{part.text}</span>
                    )
                  )}
                </p>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
