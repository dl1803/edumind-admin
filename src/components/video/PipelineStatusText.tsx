import { CheckCircle, CircleDashed, CloudArrowUp, Sparkle, WarningCircle } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { VideoOverallStatus } from "@/types/video.types";

export const PIPELINE_STATUS_DISPLAY: Record<VideoOverallStatus, { label: string; textClassName: string }> = {
  uploading: { label: "Đang tải lên", textClassName: "bg-blue-50 text-blue-800" },
  uploaded: { label: "Chờ xử lý", textClassName: "bg-neutral-100 text-neutral-700" },
  processing: { label: "Đang xử lý", textClassName: "bg-primary-50 text-primary-800" },
  completed: { label: "Hoàn tất", textClassName: "bg-emerald-50 text-emerald-800" },
  failed: { label: "Lỗi", textClassName: "bg-error-100 text-error-700" },
};

interface PipelineStatusTextProps {
  status: VideoOverallStatus;
  className?: string;
}

export function PipelineStatusText({ status, className }: PipelineStatusTextProps) {
  const display = PIPELINE_STATUS_DISPLAY[status] ?? {
    label: status || "Không xác định",
    textClassName: "bg-neutral-100 text-neutral-700",
  };

  const Icon = {
    uploading: CloudArrowUp, uploaded: CircleDashed, processing: Sparkle,
    completed: CheckCircle, failed: WarningCircle,
  }[status] ?? CircleDashed;

  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium leading-[18px]", display.textClassName, className)}>
      <Icon size={16} aria-hidden="true" />
      {display.label}
    </span>
  );
}

