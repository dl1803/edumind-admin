import axios from "axios";
import { apiClient } from "./api-client";
import { PaginatedResponse } from "@/types/api.types";
import {
  PIPELINE_STEP_ORDER,
  findFailedPipelineStep,
  humanizePipelineStepMessage,
} from "@/lib/pipeline";
import { mockGetVideos } from "./mock/videoList.mock";
import {
  mockCancelPipeline,
  mockGetPipelineStatus,
  mockRetryPipelineStep,
} from "./mock/pipeline.mock";
import {
  BackendCancelUploadResponse,
  BackendCompleteUploadResponse,
  BackendInitUploadResponse,
  BackendPartUrlResponse,
  BackendPipelineListResponse,
  BackendPipelineStatus,
  BackendPipelineStep,
  BackendRetryPipelineResponse,
  BackendSummarizeResponse,
  CancelUploadResponse,
  CompleteUploadRequest,
  CompleteUploadResponse,
  InitUploadRequest,
  InitUploadResponse,
  LessonSummary,
  PartUrlRequest,
  PartUrlResponse,
  PipelineStep,
  PipelineStepName,
  PipelineStepStatus,
  SummarizeLessonOptions,
  VideoListItem,
  VideoListParams,
  VideoOverallStatus,
  VideoPipeline,
} from "@/types/video.types";

function unwrap<T>(body: unknown, requiredKey: string): T {
  if (body && typeof body === "object" && !(requiredKey in body) && "data" in body) {
    return (body as { data: T }).data;
  }
  return body as T;
}

const DEFAULT_VIDEO_PAGE_SIZE = 10;

const OVERALL_STATUSES: VideoOverallStatus[] = [
  "uploading",
  "uploaded",
  "processing",
  "completed",
  "failed",
];

const STEP_STATUSES: PipelineStepStatus[] = ["pending", "processing", "completed", "failed"];

export function isVideoMockEnabled(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK === "true";
}

function normalizeStepName(value: string | undefined): PipelineStepName | null {
  const name = typeof value === "string" ? value.toLowerCase() : "";
  if (name === "stt") return "transcribe";
  return PIPELINE_STEP_ORDER.find((candidate) => candidate === name) ?? null;
}

function normalizeStepStatus(value: string | undefined): PipelineStepStatus | undefined {
  const status = typeof value === "string" ? value.toLowerCase() : "";
  return STEP_STATUSES.find((candidate) => candidate === status);
}

function mapPipelineStep(raw: BackendPipelineStep | null | undefined): PipelineStep | null {
  if (!raw || typeof raw !== "object") return null;
  const step = normalizeStepName(raw.step);
  const status = normalizeStepStatus(raw.status);
  if (!step || !status) return null;
  return {
    step,
    status,
    progress: typeof raw.progress === "number" ? raw.progress : null,
    errorMessage: raw.error_message ?? null,
    startedAt: raw.started_at ?? null,
    completedAt: raw.completed_at ?? null,
  };
}

function deriveOverallStatus(steps: PipelineStep[]): VideoOverallStatus {
  if (steps.some((item) => item.status === "failed")) return "failed";
  if (
    steps.length === PIPELINE_STEP_ORDER.length &&
    steps.every((item) => item.status === "completed")
  ) {
    return "completed";
  }
  const upload = steps.find((item) => item.step === "upload");
  if (upload?.status !== "completed") return "uploading";
  return steps.some((item) => item.status === "processing") ? "processing" : "uploaded";
}

function resolveOverallStatus(value: string | undefined, steps: PipelineStep[]): VideoOverallStatus {
  const status = (value ?? "").toLowerCase();
  return OVERALL_STATUSES.find((candidate) => candidate === status) ?? deriveOverallStatus(steps);
}

export function mapPipelineResponse(raw: BackendPipelineStatus | null | undefined): VideoPipeline {
  if (!raw || typeof raw !== "object") {
    throw new Error("Phản hồi trạng thái pipeline không hợp lệ hoặc rỗng.");
  }
  const steps = (Array.isArray(raw.steps) ? raw.steps : [])
    .map(mapPipelineStep)
    .filter((item): item is PipelineStep => item !== null);
  return {
    videoId: raw.video_id,
    lessonId: raw.lesson_id ?? "",
    lessonTitle: raw.lesson_title ?? "",
    steps,
    overallStatus: resolveOverallStatus(raw.overall_status, steps),
    errorMessage: raw.error_message ?? null,
    startedAt: raw.started_at ?? null,
    completedAt: raw.completed_at ?? null,
  };
}

export function mapVideoListItem(raw: BackendPipelineStatus): VideoListItem {
  const pipeline = mapPipelineResponse(raw);
  const resolvedStartedAt =
    pipeline.startedAt ||
    pipeline.steps.find((s) => Boolean(s.startedAt))?.startedAt ||
    null;

  return {
    videoId: pipeline.videoId,
    lessonId: pipeline.lessonId,
    lessonTitle: pipeline.lessonTitle,
    overallStatus: pipeline.overallStatus,
    thumbnailUrl: null,
    courseTitle: raw.course_title?.trim() || undefined,
    durationSec: raw.duration_seconds ?? null,
    fileSizeMb: raw.file_size_bytes == null ? undefined : raw.file_size_bytes / (1024 * 1024),
    uploadedAt: resolvedStartedAt ?? "",
  };
}

export async function fetchPipelineStatus(videoId: string): Promise<VideoPipeline | null> {
  try {
    const response = await apiClient.get<unknown>(
      `/admin/pipeline/${encodeURIComponent(videoId)}/status`
    );
    return mapPipelineResponse(unwrap<BackendPipelineStatus>(response.data, "overall_status"));
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}

async function resolveRetryStep(
  videoId: string,
  step?: PipelineStepName
): Promise<PipelineStepName> {
  if (step) return step;
  const pipeline = await fetchPipelineStatus(videoId);
  const failedStep = pipeline && findFailedPipelineStep(pipeline.steps)?.step.step;
  if (!failedStep) throw new Error("Chưa xác định được bước gặp lỗi để thử lại.");
  return failedStep;
}

export const videoService = {
  async initUpload(request: InitUploadRequest): Promise<InitUploadResponse> {
    const response = await apiClient.post<unknown>("/admin/videos/upload/init", {
      lesson_id: request.lessonId,
      file_name: request.fileName,
      file_size: request.fileSize,
      content_type: request.contentType,
    });
    const raw = unwrap<BackendInitUploadResponse>(response.data, "upload_id");
    if (!raw?.video_id || !raw.upload_id || !Number.isSafeInteger(raw.part_size) || raw.part_size <= 0 ||
        raw.total_parts !== Math.ceil(request.fileSize / raw.part_size) ||
        (raw.parts_uploaded != null && !Array.isArray(raw.parts_uploaded))) {
      throw new Error("Thông tin phiên tải video không hợp lệ.");
    }
    return {
      videoId: raw.video_id,
      uploadId: raw.upload_id,
      partSize: raw.part_size,
      totalParts: raw.total_parts,
      partsUploaded: raw.parts_uploaded ?? [],
    };
  },

  async getPartUrl(request: PartUrlRequest): Promise<PartUrlResponse> {
    const response = await apiClient.post<unknown>("/admin/videos/upload", {
      video_id: request.videoId,
      upload_id: request.uploadId,
      part_number: request.partNumber,
    });
    const raw = unwrap<BackendPartUrlResponse>(response.data, "presigned_url");
    return { presignedUrl: raw.presigned_url, expiresAt: raw.expires_at };
  },

  async completeUpload(request: CompleteUploadRequest): Promise<CompleteUploadResponse> {
    const response = await apiClient.post<unknown>("/admin/videos/upload/complete", {
      video_id: request.videoId,
      upload_id: request.uploadId,
      parts: request.parts.map((part) => ({ part_number: part.partNumber, etag: part.etag })),
    });
    const raw = unwrap<BackendCompleteUploadResponse>(response.data, "overall_status");
    return { videoId: raw.video_id, overallStatus: raw.overall_status, message: raw.message };
  },

  async cancelUpload(videoId: string): Promise<CancelUploadResponse> {
    const response = await apiClient.put<unknown>(`/admin/pipeline/${encodeURIComponent(videoId)}/cancel`);
    const raw = unwrap<BackendCancelUploadResponse>(response.data, "overall_status");
    const message = raw.message || (response.data as { message?: string })?.message || "Đã hủy xử lý.";
    return { message, overallStatus: raw.overall_status, deleted: Boolean(raw.deleted) };
  },

  async deleteVideo(videoId: string): Promise<{ message: string; videoId?: string }> {
    const response = await apiClient.delete<unknown>(`/admin/videos/${encodeURIComponent(videoId)}`);
    const raw = (response.data as { message?: string; video_id?: string; data?: { message?: string; video_id?: string } }) ?? {};
    const payload = raw.data ?? raw;
    return {
      message: payload.message || raw.message || "Đã xóa video thành công.",
      videoId: payload.video_id ?? videoId,
    };
  },

  async getVideos(params?: VideoListParams): Promise<PaginatedResponse<VideoListItem>> {
    if (isVideoMockEnabled()) {
      return mockGetVideos(params);
    }
    const page = params?.page ?? 1;
    const pageSize = params?.limit ?? DEFAULT_VIDEO_PAGE_SIZE;
    const search = params?.search?.trim();
    const response = await apiClient.get<unknown>("/admin/pipeline", {
      params: {
        page,
        page_size: pageSize,
        ...(params?.status ? { status: params.status } : {}),
        ...(search ? { search } : {}),
      },
    });

    const resData = response.data;
    const rawItems: BackendPipelineStatus[] = Array.isArray(resData)
      ? resData
      : resData && typeof resData === "object" && "data" in resData && Array.isArray((resData as any).data)
      ? (resData as any).data
      : resData && typeof resData === "object" && "items" in resData && Array.isArray((resData as any).items)
      ? (resData as any).items
      : [];

    if (!rawItems.length && resData && typeof resData === "object" && !("data" in resData) && !("items" in resData) && !Array.isArray(resData)) {
      throw new Error("Phản hồi danh sách video không đúng định dạng hợp đồng.");
    }

    const items = rawItems.map(mapVideoListItem);
    const rawObj = resData && typeof resData === "object" ? (resData as Record<string, any>) : {};
    const total = typeof rawObj.total === "number" ? rawObj.total : items.length;
    const resolvedPage = typeof rawObj.page === "number" ? rawObj.page : page;
    const resolvedPageSize =
      typeof rawObj.page_size === "number"
        ? rawObj.page_size
        : typeof rawObj.pageSize === "number"
        ? rawObj.pageSize
        : pageSize;
    const resolvedTotalPages =
      typeof rawObj.total_pages === "number"
        ? rawObj.total_pages
        : typeof rawObj.totalPages === "number"
        ? rawObj.totalPages
        : Math.ceil(total / resolvedPageSize);

    return {
      items,
      total,
      page: resolvedPage,
      pageSize: resolvedPageSize,
      totalPages: resolvedTotalPages || 1,
    };
  },

  async getPipelineStatus(videoId: string): Promise<VideoPipeline | null> {
    if (isVideoMockEnabled()) {
      return mockGetPipelineStatus(videoId);
    }
    return fetchPipelineStatus(videoId);
  },

  async retryPipelineStep(
    videoId: string,
    step?: PipelineStepName
  ): Promise<{ message: string; videoId: string }> {
    if (isVideoMockEnabled()) {
      return mockRetryPipelineStep(videoId, step);
    }
    const targetStep = await resolveRetryStep(videoId, step);
    const response = await apiClient.post<unknown>(
      `/admin/pipeline/${encodeURIComponent(videoId)}/retry`,
      null,
      { params: { step: targetStep } }
    );
    const raw = unwrap<BackendRetryPipelineResponse>(response.data, "video_id");
    const rawMessage = raw.message || (response.data as { message?: string })?.message;
    const message = humanizePipelineStepMessage(rawMessage, targetStep);
    return { message, videoId: raw.video_id };
  },

  async cancelPipeline(videoId: string): Promise<CancelUploadResponse> {
    if (isVideoMockEnabled()) {
      return mockCancelPipeline(videoId);
    }
    return videoService.cancelUpload(videoId);
  },

  async summarizeLesson(
    lessonId: string,
    options?: SummarizeLessonOptions,
    signal?: AbortSignal
  ): Promise<LessonSummary> {
    if (isVideoMockEnabled()) {
      throw new Error("Chế độ dữ liệu mẫu không gọi API tóm tắt AI.");
    }
    const response = await apiClient.post<unknown>(
      `/lessons/${encodeURIComponent(lessonId)}/summarize`,
      {
        scope: options?.scope ?? "full",
        ...(options?.chapterId ? { chapter_id: options.chapterId } : {}),
        force_regenerate: Boolean(options?.forceRegenerate),
      },
      { ...(signal && { signal }) }
    );
    const raw = unwrap<BackendSummarizeResponse>(response.data, "summary");
    if (!raw || typeof raw !== "object" || typeof raw.summary !== "string") {
      throw new Error("Phản hồi tóm tắt bài giảng không đúng định dạng hợp đồng.");
    }
    return {
      summary: raw.summary,
      keyTimestamps: Array.isArray(raw.key_timestamps)
        ? raw.key_timestamps.map((item) => ({
            label: item.label,
            startTime: item.start_time,
            endTime: item.end_time,
          }))
        : [],
      isCached: Boolean(raw.is_cached),
      generatedAt: raw.generated_at ?? "",
      summariesRemaining: raw.summaries_remaining ?? 0,
      dailyLimit: raw.daily_limit ?? 0,
    };
  },
};
