"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowClockwise,
  ArrowLeft,
  ArrowRight,
  WarningCircle,
} from "@phosphor-icons/react";
import { TopBarContent } from "@/context/TopBarContext";
import { usePipelineStatus } from "@/hooks/usePipelineStatus";
import { usePipelineActions } from "@/hooks/usePipelineActions";
import {
  findFailedPipelineStep,
  formatElapsedDuration,
} from "@/lib/pipeline";
import { formatDateTime } from "@/lib/utils";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PipelineStatusText } from "@/components/video/PipelineStatusText";
import { PipelineStepper } from "@/components/video/PipelineStepper";
import { PipelineLogPanel } from "@/components/video/PipelineLogPanel";
import { PipelineErrorDetails } from "@/components/video/PipelineErrorDetails";

function PipelineContent() {
  const searchParams = useSearchParams();
  const rawVideoId = searchParams.get("videoId");
  const videoId = rawVideoId?.trim() || null;

  const { data, isError, isFetching, refetch, dataUpdatedAt } = usePipelineStatus(videoId);
  const { retry, cancel } = usePipelineActions(videoId);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);

  const topBar = (
    <TopBarContent
      breadcrumb={
        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/videos"
            className="text-neutral-500 hover:text-purple-700 font-medium transition"
          >
            Video &amp; Xử lý AI
          </Link>
          <span className="text-neutral-300">/</span>
          <Link
            href="/videos"
            className="text-neutral-500 hover:text-purple-700 font-medium transition"
          >
            Kho video bài học
          </Link>
          <span className="text-neutral-300">/</span>
          <h1 className="text-sm font-bold text-neutral-900">Theo dõi xử lý video</h1>
        </div>
      }
      actions={
        <Link
          href="/videos"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-neutral-200 bg-white hover:bg-purple-50 text-xs font-semibold text-neutral-700 transition"
        >
          <ArrowLeft size={14} />
          <span>Về kho video bài học</span>
        </Link>
      }
    />
  );

  if (!videoId || (!isError && data === null)) {
    return (
      <div className="min-h-[calc(100vh-220px)] flex flex-col items-center justify-center p-6">
        {topBar}
        <div className="max-w-md w-full text-center space-y-4 bg-white p-8 rounded-2xl border border-purple-100 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <WarningCircle size={28} weight="fill" />
          </div>
          <h2 className="text-base font-bold text-neutral-900">
            Không tìm thấy thông tin video
          </h2>
          <p className="text-xs text-neutral-500 leading-relaxed">
            {videoId
              ? "Mã video không tồn tại hoặc đã bị xóa khỏi hệ thống."
              : "Vui lòng chọn một video từ kho bài học để theo dõi tiến trình xử lý."}
          </p>
          <div className="pt-1">
            <Link
              href="/videos"
              className="inline-flex items-center justify-center h-9 px-5 text-xs font-semibold text-white grad-nebula rounded-xl hover:opacity-95 transition shadow-nebula"
            >
              Về kho video bài học
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const status = data?.overallStatus;
  const isCompleted = status === "completed";
  const isFailed = status === "failed";
  const canCancel = status === "uploading" || status === "processing";

  const resolvedStartedAt =
    data?.startedAt ||
    data?.steps?.find((s) => Boolean(s.startedAt))?.startedAt ||
    null;
  const resolvedCompletedAt =
    data?.completedAt ||
    (isCompleted ? data?.steps?.slice().reverse().find((s) => Boolean(s.completedAt))?.completedAt : null);
  const totalElapsed =
    isCompleted && data ? formatElapsedDuration(resolvedStartedAt, resolvedCompletedAt) : null;

  const failedStepName =
    isFailed && data ? findFailedPipelineStep(data.steps)?.step.step : undefined;
  const canRetry = Boolean(failedStepName);
  const cancelHint = canCancel
    ? "Dừng xử lý video này"
    : "Chỉ dừng được khi video đang tải lên hoặc đang xử lý";
  const retryHint = canRetry
    ? "Thử lại bước xử lý gặp sự cố"
    : isFailed ? "Chưa xác định được bước gặp lỗi" : "Chỉ thử lại được khi video gặp lỗi";

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {topBar}

      {isError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-4 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="text-rose-600 shrink-0" />
            <span>Không thể tải tiến trình xử lý video. Vui lòng thử lại.</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 px-3.5 rounded-xl border border-rose-300 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-60 disabled:cursor-not-allowed font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <ArrowClockwise size={14} className={isFetching ? "animate-spin" : undefined} />
            <span>{isFetching ? "Đang thử lại..." : "Thử lại"}</span>
          </button>
        </div>
      )}

      {!data && !isError && (
        <div role="status" aria-busy="true" className="space-y-6">
          <div className="bg-white rounded-2xl border border-purple-100 shadow-xs p-6 space-y-3">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-3.5 w-80" />
            <Skeleton className="h-3.5 w-48" />
          </div>
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-52 w-full rounded-2xl" />
          <span className="sr-only">Đang tải tiến trình xử lý video...</span>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <section
            aria-label="Thông tin tiến trình video"
            className="bg-white rounded-2xl border border-purple-100 shadow-xs p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <h2 className="text-lg font-bold text-neutral-900 truncate">
                  {data.lessonTitle || "Video chưa gán bài giảng"}
                </h2>
                <p className="text-xs text-neutral-500">
                  Tự động tạo phụ đề và đồng bộ dữ liệu cho Trợ giảng AI
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span title={cancelHint} className="inline-flex">
                  <button
                    type="button"
                    onClick={() => setIsCancelDialogOpen(true)}
                    disabled={!canCancel || cancel.isPending}
                    className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  >
                    Dừng xử lý
                  </button>
                </span>
                <span title={retryHint} className="inline-flex">
                  <button
                    type="button"
                    onClick={() => retry.mutate(failedStepName)}
                    disabled={!canRetry || retry.isPending}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-rose-300 bg-white text-rose-700 hover:bg-rose-50 text-xs font-semibold transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <ArrowClockwise size={14} weight="bold" className={retry.isPending ? "animate-spin" : undefined} />
                    <span>{retry.isPending ? "Đang thử lại..." : "Thử lại"}</span>
                  </button>
                </span>

                {isCompleted && (
                  <Link
                    href={`/videos/transcript?videoId=${encodeURIComponent(data.videoId)}`}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold text-white grad-nebula shadow-nebula hover:opacity-95 transition"
                  >
                    <span>Duyệt phụ đề</span>
                    <ArrowRight size={14} weight="bold" />
                  </Link>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-100">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-neutral-500">
                <span>
                  Bắt đầu xử lý:{" "}
                  <strong className="font-mono font-medium text-neutral-800 tabular-nums">
                    {resolvedStartedAt ? formatDateTime(resolvedStartedAt) : "—"}
                  </strong>
                </span>
                {resolvedCompletedAt && (
                  <span>
                    Hoàn tất lúc:{" "}
                    <strong className="font-mono font-medium text-neutral-800 tabular-nums">
                      {formatDateTime(resolvedCompletedAt)}
                    </strong>
                  </span>
                )}
                {totalElapsed && (
                  <span>
                    Tổng thời gian:{" "}
                    <strong className="font-mono font-medium text-emerald-700 tabular-nums">
                      {totalElapsed}
                    </strong>
                  </span>
                )}
              </div>

              <PipelineStatusText status={data.overallStatus} className="font-semibold ml-auto" />
            </div>
          </section>

          {isFailed && data && <PipelineErrorDetails pipeline={data} />}

          {data.steps.length ? (
            <>
              <PipelineStepper steps={data.steps} />
              <PipelineLogPanel pipeline={data} updatedAt={dataUpdatedAt} />
            </>
          ) : (
            <p className="rounded-xl border border-neutral-200 bg-white p-6 text-center text-sm leading-[22px] text-neutral-600">
              Chưa có thông tin chi tiết về từng bước xử lý video.
            </p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={isCancelDialogOpen}
        title="Dừng xử lý video?"
        description="Hệ thống sẽ dừng quá trình xử lý video này. Video vẫn được lưu an toàn và bạn có thể bấm xử lý lại bất cứ lúc nào. Bạn có chắc chắn muốn dừng không?"
        confirmLabel="Dừng xử lý"
        cancelLabel="Tiếp tục xử lý"
        destructive
        size="md"
        loading={cancel.isPending}
        onConfirm={() =>
          cancel.mutate(undefined, { onSettled: () => setIsCancelDialogOpen(false) })
        }
        onClose={() => setIsCancelDialogOpen(false)}
      />
    </div>
  );
}

function PipelineLoadingFallback() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="h-28 bg-white rounded-2xl border border-purple-100 animate-pulse" />
      <div className="h-44 bg-white rounded-2xl border border-purple-100 animate-pulse" />
      <div className="h-52 bg-white rounded-2xl border border-purple-100 animate-pulse" />
    </div>
  );
}

export default function VideoPipelinePage() {
  return (
    <Suspense fallback={<PipelineLoadingFallback />}>
      <PipelineContent />
    </Suspense>
  );
}
