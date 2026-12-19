"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, WarningCircle } from "@phosphor-icons/react";
import { cn, formatDateTime } from "@/lib/utils";
import { findFailedPipelineStep } from "@/lib/pipeline";
import type { VideoPipeline } from "@/types/video.types";

const FALLBACK_ERROR_MESSAGE =
  "Hệ thống chưa thể hoàn tất bước xử lý này. Bạn có thể thử lại ở bước gặp sự cố.";

interface PipelineErrorDetailsProps {
  pipeline: VideoPipeline;
}

export function PipelineErrorDetails({ pipeline }: PipelineErrorDetailsProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const failed = findFailedPipelineStep(pipeline.steps);
  const stepLabel = failed ? `Bước ${failed.order}: ${failed.label}` : "Không xác định";
  const message = pipeline.errorMessage || failed?.step.errorMessage || FALLBACK_ERROR_MESSAGE;
  const occurredAt =
    failed?.step.completedAt || failed?.step.startedAt || pipeline.startedAt || undefined;
  const occurredAtText = formatDateTime(occurredAt);

  const handleCopy = async () => {
    if (!navigator.clipboard?.writeText) return;
    const text = [
      `Mã video: ${pipeline.videoId}`,
      `Bài giảng: ${pipeline.lessonTitle || "—"}`,
      `Bước gặp sự cố: ${stepLabel}`,
      `Thông báo lỗi: ${message}`,
      `Thời điểm: ${occurredAtText}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-rose-200 bg-rose-50">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200 p-4 sm:px-6">
        <div className="flex items-center gap-2 text-rose-700">
          <WarningCircle size={18} weight="fill" />
          <h2 className="text-base font-semibold">Chi tiết lỗi</h2>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition",
            copied
              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
              : "border-rose-300 bg-white text-rose-700 hover:bg-rose-50"
          )}
        >
          {copied ? (
            <>
              <Check size={14} weight="bold" className="text-emerald-600" />
              <span>Đã sao chép</span>
            </>
          ) : (
            <>
              <Copy size={14} weight="bold" />
              <span>Sao chép chi tiết lỗi</span>
            </>
          )}
        </button>
      </div>
      <div role="region" aria-label="Chi tiết lỗi xử lý" tabIndex={0} className="overflow-x-auto">
        <table className="w-full min-w-[680px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-rose-200/70 text-sm font-semibold text-rose-700">
              <th className="px-5 py-3 w-[25%] text-left whitespace-nowrap">Bước gặp sự cố</th>
              <th className="px-5 py-3 w-[50%] text-left whitespace-nowrap">Thông báo lỗi</th>
              <th className="px-5 py-3 w-[25%] text-left whitespace-nowrap">Thời điểm</th>
            </tr>
          </thead>
          <tbody className="text-sm leading-[22px]">
            <tr className="text-neutral-800 align-top">
              <td className="px-5 py-3 text-left font-semibold text-neutral-900 whitespace-nowrap">{stepLabel}</td>
              <td className="px-5 py-3 text-neutral-800 [overflow-wrap:anywhere]">{message}</td>
              <td className="px-5 py-3 text-left font-mono tabular-nums text-neutral-600 whitespace-nowrap">{occurredAtText}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
