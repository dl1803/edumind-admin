import { ListBadge, type BadgeTone } from "@/components/ui/Badge";
import type { VideoOverallStatus } from "@/types/video.types";

export const PIPELINE_STATUS_DISPLAY: Record<VideoOverallStatus, { label: string; tone: BadgeTone }> = {
  uploading: { label: "Đang tải lên", tone: "info" },
  uploaded: { label: "Chờ xử lý", tone: "neutral" },
  processing: { label: "Đang xử lý", tone: "warning" },
  completed: { label: "Hoàn tất", tone: "success" },
  failed: { label: "Lỗi", tone: "error" },
};

export function PipelineStatusText({ status, className }: { status: VideoOverallStatus; className?: string }) {
  const display = PIPELINE_STATUS_DISPLAY[status];
  return <ListBadge tone={display?.tone} className={className}>{display?.label ?? "Không xác định"}</ListBadge>;
}
