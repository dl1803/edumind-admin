import axios from "axios";
import { apiClient } from "./api-client";
import { fetchPipelineStatus } from "./video.service";
import {
  mockGetTranscript,
  mockGetTranscriptVersions,
  mockRestoreTranscriptVersion,
  mockSaveTranscript,
} from "./mock/transcript.mock";
import { collectSegmentErrors, validateSegmentText, TranscriptConflictError } from "@/lib/transcript";
import type {
  BackendTranscriptResponse,
  BackendUpdateTranscriptResponse,
  SaveTranscriptResult,
  Transcript,
  TranscriptSegment,
  TranscriptVersion,
} from "@/types/transcript.types";
import type { VideoOverallStatus } from "@/types/video.types";

interface ValidRawSegment {
  start: number;
  end: number;
  text: string;
}

interface TranscriptContext {
  videoId: string;
  lessonId: string;
  lessonTitle: string;
  pipelineStatus?: VideoOverallStatus;
}

export function isTranscriptMockEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_USE_MOCK_TRANSCRIPT !== undefined) {
    return process.env.NEXT_PUBLIC_USE_MOCK_TRANSCRIPT === "true";
  }
  return process.env.NEXT_PUBLIC_USE_MOCK === "true";
}

function unwrapResponse<T>(data: unknown, requiredKey: string): T {
  if (data && typeof data === "object" && !(requiredKey in data) && "data" in data) {
    return (data as { data: T }).data;
  }
  return data as T;
}

function buildSegmentId(index: number): string {
  return `seg-${String(index + 1).padStart(2, "0")}`;
}

function isValidRawSegment(item: unknown): item is ValidRawSegment {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.start === "number" &&
    Number.isFinite(candidate.start) &&
    candidate.start >= 0 &&
    typeof candidate.end === "number" &&
    Number.isFinite(candidate.end) &&
    candidate.end > candidate.start &&
    typeof candidate.text === "string" &&
    candidate.text.trim().length > 0
  );
}

export function mapTranscriptResponse(
  raw: BackendTranscriptResponse | null | undefined,
  context: TranscriptContext
): Transcript {
  if (!raw || typeof raw !== "object") {
    throw new Error("Phản hồi transcript không hợp lệ hoặc rỗng.");
  }
  const payload = unwrapResponse<BackendTranscriptResponse>(raw, "segments");
  if (!payload || typeof payload !== "object" || (payload.lesson_id && payload.lesson_id !== context.lessonId)) {
    throw new Error("Phụ đề không khớp với bài giảng.");
  }
  const segments: TranscriptSegment[] = [];
  const invalid: number[] = [];
  const rows = Array.isArray(payload.segments) ? payload.segments : [];
  rows.forEach((item, index) => {
    if (!isValidRawSegment(item) || validateSegmentText(item.text)) {
      invalid.push(index + 1);
      return;
    }
    const startMs = Math.round(item.start * 1000);
    const endMs = Math.round(item.end * 1000);
    if (startMs >= endMs || startMs < (segments[segments.length - 1]?.endMs ?? 0)) {
      invalid.push(index + 1);
      return;
    }
    segments.push({ id: buildSegmentId(index), startMs, endMs, text: item.text, edited: false });
  });
  const readOnlyReason = !Array.isArray(payload.segments)
    ? "Không nhận được danh sách đoạn phụ đề."
    : invalid.length
      ? `Có ${invalid.length} đoạn không hợp lệ, bắt đầu từ đoạn ${invalid[0]}. Chỉ hiển thị các đoạn đọc được.`
      : rows.length && !payload.transcript_id ? "Thiếu mã phụ đề để lưu thay đổi." : undefined;
  return {
    ...(readOnlyReason && { readOnlyReason, rejectedSource: payload }),
    videoId: context.videoId,
    lessonId: payload.lesson_id ?? context.lessonId,
    transcriptId: payload.transcript_id ?? undefined,
    lessonTitle: context.lessonTitle || undefined,
    version: typeof payload.version === "number" ? payload.version : 0,
    previewUrl: payload.hls_stream_url ?? "",
    segments,
    pipelineStatus: context.pipelineStatus,
  };
}

function normalizeSegmentsForSave(segments: TranscriptSegment[]): TranscriptSegment[] {
  return segments.map((item, index) => ({
    ...item,
    id: buildSegmentId(index),
    text: item.text.trim(),
  }));
}

async function fetchRealTranscript(videoId: string): Promise<Transcript | null> {
  const pipeline = await fetchPipelineStatus(videoId);
  if (!pipeline) return null;
  if (!pipeline.lessonId) {
    throw new Error("Không xác định được bài giảng của video.");
  }
  const context: TranscriptContext = {
    videoId,
    lessonId: pipeline.lessonId,
    lessonTitle: pipeline.lessonTitle,
    pipelineStatus: pipeline.overallStatus,
  };
  try {
    const response = await apiClient.get<BackendTranscriptResponse>(
      `/admin/lessons/${encodeURIComponent(pipeline.lessonId)}/transcript`
    );
    return mapTranscriptResponse(response.data, context);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      const pending = ["uploading", "uploaded", "processing"].includes(pipeline.overallStatus);
      const empty = mapTranscriptResponse({ segments: [] }, context);
      return pending ? empty : { ...empty, readOnlyReason: "Không tìm thấy phụ đề của bài giảng trên máy chủ." };
    }
    throw error;
  }
}

async function saveRealTranscript(
  segments: TranscriptSegment[],
  baseVersion: number,
  transcriptId: string | undefined
): Promise<SaveTranscriptResult> {
  if (!transcriptId) {
    throw new Error("Thiếu mã transcript để lưu thay đổi.");
  }
  if (!segments.length || Object.keys(collectSegmentErrors(segments)).length) {
    throw new Error("Không thể lưu khi phụ đề trống hoặc còn đoạn không hợp lệ.");
  }
  const normalized = normalizeSegmentsForSave(segments);
  try {
    const response = await apiClient.put<BackendUpdateTranscriptResponse>(
      `/admin/transcripts/${encodeURIComponent(transcriptId)}`,
      {
        segments: normalized.map((item) => ({
          start: item.startMs / 1000,
          end: item.endMs / 1000,
          text: item.text,
        })),
      }
    );
    const resData = unwrapResponse<BackendUpdateTranscriptResponse>(
      response.data,
      "reindexing_triggered"
    );
    return {
      version: baseVersion,
      reindexingTriggered: Boolean(resData?.reindexing_triggered),
      segments: normalized,
    };
  } catch (error) {
    if (axios.isAxiosError(error) && [409, 412].includes(error.response?.status ?? 0)) {
      throw new TranscriptConflictError();
    }
    throw error;
  }
}

export const transcriptService = {
  getTranscript: (videoId: string, version?: number): Promise<Transcript | null> => {
    if (isTranscriptMockEnabled()) return mockGetTranscript(videoId, version);
    if (version !== undefined) {
      return Promise.reject(
        new Error("Hợp đồng hiện tại chưa có API lấy transcript theo phiên bản.")
      );
    }
    return fetchRealTranscript(videoId);
  },
  getVersions: (videoId: string): Promise<TranscriptVersion[]> =>
    isTranscriptMockEnabled() ? mockGetTranscriptVersions(videoId) : Promise.resolve([]),
  saveTranscript: (
    videoId: string,
    segments: TranscriptSegment[],
    baseVersion: number,
    transcriptId?: string
  ): Promise<SaveTranscriptResult> =>
    isTranscriptMockEnabled()
      ? mockSaveTranscript(videoId, segments, baseVersion)
      : saveRealTranscript(segments, baseVersion, transcriptId),
  restoreVersion: (videoId: string, version: number): Promise<SaveTranscriptResult> =>
    isTranscriptMockEnabled()
      ? mockRestoreTranscriptVersion(videoId, version)
      : Promise.reject(
          new Error("Hợp đồng hiện tại chưa có API khôi phục phiên bản transcript.")
        ),
};
