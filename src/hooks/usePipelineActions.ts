import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/useToast";
import { videoService } from "@/services/video.service";
import type { PipelineStepName } from "@/types/video.types";

type PipelineAction = "retry" | "cancel" | "delete";

interface ApiErrorLike {
  message?: string;
  response?: {
    status?: number;
    data?: { error?: { code?: string; message?: string } };
  };
}

const CONFLICT_MESSAGES: Record<PipelineAction, string> = {
  retry: "Video không còn ở trạng thái lỗi nên không thể thử lại.",
  cancel: "Video không còn đang xử lý nên không thể hủy.",
  delete: "Không thể xóa video đã hoàn tất của khóa học đang xuất bản.",
};

const FALLBACK_MESSAGES: Record<PipelineAction, string> = {
  retry: "Không thể thử lại. Vui lòng thử lại sau.",
  cancel: "Không thể hủy xử lý. Vui lòng thử lại sau.",
  delete: "Không thể xóa video. Vui lòng thử lại sau.",
};

export function resolveActionErrorMessage(error: unknown, action: PipelineAction): string {
  const apiError = error as ApiErrorLike | null;
  const status = apiError?.response?.status;
  if (status === 404) return "Video không tồn tại hoặc đã bị xóa.";
  if (status === 409) {
    return apiError?.response?.data?.error?.message || CONFLICT_MESSAGES[action];
  }
  return (
    apiError?.response?.data?.error?.message ||
    apiError?.message ||
    FALLBACK_MESSAGES[action]
  );
}

export function usePipelineActions(videoId: string | null) {
  const queryClient = useQueryClient();

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["pipeline", videoId] });
    queryClient.invalidateQueries({ queryKey: ["videos"] });
  };

  const retry = useMutation({
    mutationFn: (step: PipelineStepName | undefined) =>
      videoService.retryPipelineStep(videoId as string, step ?? "transcribe"),
    onSuccess: (result) => toast.success(result.message),
    onError: (error) => toast.error(resolveActionErrorMessage(error, "retry")),
    onSettled: refresh,
  });

  const cancel = useMutation({
    mutationFn: () => videoService.cancelPipeline(videoId as string),
    onSuccess: (result) =>
      toast.success(
        result.deleted
          ? "Đã hủy tải lên và xóa bản ghi video chưa hoàn tất."
          : result.message
      ),
    onError: (error) => toast.error(resolveActionErrorMessage(error, "cancel")),
    onSettled: (_data, _error) => {
      if (!_data?.deleted) {
        queryClient.invalidateQueries({ queryKey: ["pipeline", videoId] });
      }
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  const remove = useMutation({
    mutationFn: () => videoService.deleteVideo(videoId as string),
    onSuccess: (result) => toast.success(result.message),
    onError: (error) => toast.error(resolveActionErrorMessage(error, "delete")),
    onSettled: () => {
      queryClient.removeQueries({ queryKey: ["pipeline", videoId] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  return { retry, cancel, remove };
}

