"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowClockwise,
  ArrowLeft,
  ArrowRight,
  WarningCircle,
} from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/PageHeader";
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawVideoId = searchParams.get("videoId");
  const videoId = rawVideoId?.trim() || null;

  const { data, isError, isFetching, refetch, dataUpdatedAt } = usePipelineStatus(videoId);
  const { retry, cancel } = usePipelineActions(videoId);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);

  const topBar = (
    <TopBarContent
      breadcrumb={
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Link
            href="/videos"
            className="hidden font-medium text-neutral-600 hover:text-primary-700 sm:block"
          >
            Video &amp; Xử lý AI
          </Link>
          <span className="hidden sm:block">/</span>
          <Link
            href="/videos"
            className="shrink-0 text-neutral-600 hover:text-primary-700"
          >
            Kho video bài học
          </Link>
          <span className="text-neutral-300">/</span>
          <span className="truncate font-medium">Tiến trình xử lý</span>
        </div>
      }
    />
  );

  if (!videoId || (!isError && data === null)) {
    return (
      <div className="grid min-h-96 place-items-center">
        {topBar}
        <div className="max-w-md w-full text-center space-y-4 bg-white p-8 rounded-xl border border-neutral-200 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <WarningCircle size={28} weight="fill" />
          </div>
          <h1 className="text-lg font-semibold">
            Không tìm thấy thông tin video
          </h1>
          <p className="text-sm leading-[22px] text-neutral-600">
            {videoId
              ? "Mã video không tồn tại hoặc đã bị xóa khỏi hệ thống."
              : "Vui lòng chọn một video từ kho bài học để theo dõi tiến trình xử lý."}
          </p>
          <div className="pt-1">
            <Link
              href="/videos"
              className="inline-flex h-10 items-center rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800"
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
  const canCancel = status === "uploading" || status === "processing" || status === "uploaded";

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
    : "Chỉ dừng được khi video đang tải lên, chờ xử lý hoặc đang xử lý";
  const retryHint = canRetry
    ? "Thử lại bước xử lý gặp sự cố"
    : isFailed ? "Chưa xác định được bước gặp lỗi" : "Chỉ thử lại được khi video gặp lỗi";

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {topBar}
      <PageHeader
        title="Tiến trình xử lý video"
        description="Theo dõi quá trình tạo phụ đề và đồng bộ dữ liệu cho Trợ giảng AI."
        actions={
          <Link href="/videos" className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium hover:bg-neutral-50">
            <ArrowLeft size={16} /> Về kho video
          </Link>
        }
      />
      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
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
          <div className="bg-white rounded-xl border border-neutral-200 shadow-xs p-6 space-y-3">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3.5 w-48" />
          </div>
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
          <span className="sr-only">Đang tải tiến trình xử lý video...</span>
        </div>
      )}

      {data && (
        <div className="min-w-0 space-y-4 sm:space-y-6">
          <section
            aria-label="Thông tin tiến trình video"
            className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1 basis-72 space-y-2">
                <h2 className="text-lg font-semibold leading-[26px] text-neutral-900 [overflow-wrap:anywhere]">
                  {data.lessonTitle || "Video chưa gán bài giảng"}
                </h2>
                <PipelineStatusText status={data.overallStatus} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span title={cancelHint} className="inline-flex">
                  <button
                    type="button"
                    onClick={() => setIsCancelDialogOpen(true)}
                    disabled={!canCancel || cancel.isPending}
                    className="inline-flex items-center justify-center h-10 px-4 rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-sm font-medium transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  >
                    Dừng xử lý
                  </button>
                </span>
                <span title={retryHint} className="inline-flex">
                  <button
                    type="button"
                    onClick={() => retry.mutate(failedStepName)}
                    disabled={!canRetry || retry.isPending}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-rose-300 bg-white text-rose-700 hover:bg-rose-50 text-sm font-medium transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <ArrowClockwise size={14} weight="bold" className={retry.isPending ? "animate-spin" : undefined} />
                    <span>{retry.isPending ? "Đang thử lại..." : "Thử lại"}</span>
                  </button>
                </span>

                {isCompleted && (
                  <Link
                    href={`/videos/transcript?videoId=${encodeURIComponent(data.videoId)}`}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800"
                  >
                    <span>Duyệt phụ đề</span>
                    <ArrowRight size={14} weight="bold" />
                  </Link>
                )}
              </div>
            </div>

            <div className="border-t border-neutral-200 pt-4">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-neutral-600">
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

            </div>
            {data.steps.length > 0 && <PipelineStepper steps={data.steps} />}
          </section>

          {isFailed && data && <PipelineErrorDetails pipeline={data} />}

          {data.steps.length ? (
            <>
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
          cancel.mutate(undefined, {
            onSuccess: (result) => {
              if (result.deleted) router.push("/videos");
            },
            onSettled: () => setIsCancelDialogOpen(false),
          })
        }
        onClose={() => setIsCancelDialogOpen(false)}
      />
    </div>
  );
}

function PipelineLoadingFallback() {
  return (
    <div className="space-y-6">
      <div className="h-28 bg-white rounded-xl border border-neutral-200 animate-pulse" />
      <div className="h-44 bg-white rounded-xl border border-neutral-200 animate-pulse" />
      <div className="h-52 bg-white rounded-xl border border-neutral-200 animate-pulse" />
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
