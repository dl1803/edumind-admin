"use client";

import { Article, CloudArrowUp, FilmStrip, Sparkle } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import {
  PIPELINE_STEP_LABELS,
  PIPELINE_STEP_ORDER,
  PIPELINE_STEP_STATUS_DISPLAY,
  formatClockTime,
  formatElapsedDuration,
} from "@/lib/pipeline";
import type {
  PipelineStep,
  PipelineStepName,
  PipelineStepStatus,
} from "@/types/video.types";

const STEP_ICONS: Record<PipelineStepName, typeof CloudArrowUp> = {
  upload: CloudArrowUp,
  transcode: FilmStrip,
  transcribe: Article,
  index: Sparkle,
};

const PROGRESS_BAR_FILL: Record<PipelineStepStatus, string> = {
  completed: "bg-emerald-500",
  processing: "bg-primary-700",
  failed: "bg-rose-500",
  pending: "bg-neutral-200",
};

interface PipelineStepperProps {
  steps: PipelineStep[];
}

function resolveStepPercent(status: PipelineStepStatus, rawProgress: number | null | undefined): number {
  if (status === "completed") return 100;
  if (status === "pending") return 0;
  if (rawProgress === null || rawProgress === undefined || !Number.isFinite(rawProgress)) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round(rawProgress)));
}

function getStepTimeSummary(step: PipelineStep | undefined): string | null {
  if (!step) return null;
  const elapsed = formatElapsedDuration(step.startedAt, step.completedAt);
  if (elapsed) {
    return step.status === "failed" ? `Dừng sau ${elapsed}` : `Thời gian: ${elapsed}`;
  }
  if (step.startedAt) {
    return `Bắt đầu lúc ${formatClockTime(step.startedAt)}`;
  }
  return null;
}

export function PipelineStepper({ steps }: PipelineStepperProps) {
  return (
    <section
      aria-label="Tiến trình xử lý video"
      className="border-t border-neutral-200 pt-4"
    >
      <ol
        aria-label="Các bước xử lý video"
        className="grid gap-4 md:grid-cols-4 md:gap-6"
      >
        {PIPELINE_STEP_ORDER.map((name, index) => {
          const current = steps.find((item) => item.step === name);
          if (!current) {
            return (
              <li key={name} className="min-w-0 space-y-2 text-sm leading-[22px]">
                <p className="font-medium">{index + 1}. {PIPELINE_STEP_LABELS[name]}</p>
                <p className="text-neutral-600">Chưa có thông tin</p>
              </li>
            );
          }
          const status = current.status;
          const display = PIPELINE_STEP_STATUS_DISPLAY[status];
          const Icon = STEP_ICONS[name];
          const barPercent = resolveStepPercent(status, current?.progress);
          const timeSummary = getStepTimeSummary(current);

          return (
            <li
              key={name}
              className="min-w-0 space-y-2 rounded-lg max-md:border-b max-md:border-neutral-200 max-md:pb-4 max-md:last:border-0 max-md:last:pb-0"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-lg",
                    status === "processing" && "bg-primary-100 text-primary-700",
                    status === "failed" && "bg-rose-100 text-rose-700",
                    status === "completed" && "bg-emerald-100 text-emerald-800",
                    status === "pending" && "bg-neutral-100 text-neutral-600"
                  )}>
                    <Icon size={18} weight="bold" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-semibold text-neutral-900">
                    {index + 1}. {PIPELINE_STEP_LABELS[name]}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={cn("font-semibold", status === "processing" ? "text-primary-700" : display.textClassName)}>
                      {display.label}
                    </span>
                    <span
                      className={cn(
                        "font-mono font-semibold tabular-nums",
                      status === "processing" ? "text-primary-700" : display.textClassName
                      )}
                    >
                      {barPercent}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`Tiến độ bước ${PIPELINE_STEP_LABELS[name]}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={barPercent}
                    className="h-2 w-full overflow-hidden rounded bg-neutral-100"
                  >
                    <div
                      className={cn("h-full transition-[width] duration-300", PROGRESS_BAR_FILL[status])}
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {timeSummary ? (
                <p className="font-mono text-xs leading-[18px] tabular-nums text-neutral-600">
                  {timeSummary}
                </p>
              ) : (
                <p className="text-xs leading-[18px] text-neutral-600">
                  {status === "completed"
                    ? "Đã hoàn tất"
                    : status === "processing"
                    ? "Đang thực hiện"
                    : status === "failed"
                    ? "Đã dừng do lỗi"
                    : "Chưa bắt đầu"}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
