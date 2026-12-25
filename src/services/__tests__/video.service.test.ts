import { apiClient } from "../api-client";
import { mapPipelineResponse, mapVideoListItem, isVideoMockEnabled, videoService } from "../video.service";
import type { BackendPipelineStatus } from "@/types/video.types";

jest.mock("../api-client", () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPost = apiClient.post as jest.Mock;

describe("videoService mappers & flags", () => {
  const originalMockFlag = process.env.NEXT_PUBLIC_USE_MOCK;

  afterEach(() => {
    process.env.NEXT_PUBLIC_USE_MOCK = originalMockFlag;
  });

  it("nhận diện đúng cờ mock qua biến môi trường", () => {
    process.env.NEXT_PUBLIC_USE_MOCK = "true";
    expect(isVideoMockEnabled()).toBe(true);

    process.env.NEXT_PUBLIC_USE_MOCK = "false";
    expect(isVideoMockEnabled()).toBe(false);

    delete process.env.NEXT_PUBLIC_USE_MOCK;
    expect(isVideoMockEnabled()).toBe(false);
  });

  it("ném lỗi an toàn khi dữ liệu pipeline trả về null hoặc không hợp lệ", () => {
    expect(() => mapPipelineResponse(null)).toThrow("Phản hồi trạng thái pipeline không hợp lệ hoặc rỗng.");
    expect(() => mapPipelineResponse(undefined)).toThrow("Phản hồi trạng thái pipeline không hợp lệ hoặc rỗng.");
  });

  it("chuẩn hóa alias stt thành transcribe và lọc bỏ bước không hợp lệ", () => {
    const raw: BackendPipelineStatus = {
      video_id: "vid-test-01",
      lesson_id: "les-01",
      lesson_title: "Bài học 1",
      overall_status: "processing",
      steps: [
        { step: "upload", status: "completed", progress: 100 },
        { step: "stt", status: "processing", progress: 50 },
        { step: "unknown_step", status: "pending" },
        { step: "transcode", status: "unexpected" },
      ],
    };

    const mapped = mapPipelineResponse(raw);
    expect(mapped.videoId).toBe("vid-test-01");
    expect(mapped.steps).toHaveLength(2);
    expect(mapped.steps[1].step).toBe("transcribe");
    expect(mapped.steps[1].status).toBe("processing");
  });

  it("suy luận overallStatus hợp lệ nếu backend trả về trạng thái lạ", () => {
    const raw: BackendPipelineStatus = {
      video_id: "vid-test-02",
      overall_status: "custom_status",
      steps: [
        { step: "upload", status: "completed" },
        { step: "transcode", status: "failed", error_message: "FFmpeg error" },
      ],
    };

    const mapped = mapPipelineResponse(raw);
    expect(mapped.overallStatus).toBe("failed");
  });

  it("mapVideoListItem ánh xạ đúng và gán null cho các trường thiếu của hợp đồng 08", () => {
    const raw: BackendPipelineStatus = {
      video_id: "vid-test-03",
      lesson_id: "les-03",
      lesson_title: "Bài học 3",
      overall_status: "completed",
      started_at: "2026-11-13T10:00:00Z",
    };

    const item = mapVideoListItem(raw);
    expect(item.videoId).toBe("vid-test-03");
    expect(item.lessonTitle).toBe("Bài học 3");
    expect(item.thumbnailUrl).toBeNull();
    expect(item.durationSec).toBeNull();
    expect(item.uploadedAt).toBe("2026-11-13T10:00:00Z");
  });

  it("mapVideoListItem fallback lấy started_at từ steps khi root started_at bị null", () => {
    const raw: BackendPipelineStatus = {
      video_id: "vid-test-04",
      lesson_id: "les-04",
      lesson_title: "Bài học 4",
      overall_status: "processing",
      started_at: null,
      steps: [
        { step: "upload", status: "completed", started_at: "2026-11-20T23:38:03Z" },
      ],
    };

    const item = mapVideoListItem(raw);
    expect(item.uploadedAt).toBe("2026-11-20T23:38:03Z");
  });

  it("getVideos truyền search lên /admin/pipeline khi tắt mock", async () => {
    process.env.NEXT_PUBLIC_USE_MOCK = "false";
    mockedGet.mockResolvedValueOnce({
      data: { data: [], total: 0, page: 1, page_size: 10, total_pages: 1 },
    });

    await videoService.getVideos({ page: 1, limit: 10, search: "  FastAPI  " });

    expect(mockedGet).toHaveBeenCalledWith("/admin/pipeline", {
      params: { page: 1, page_size: 10, search: "FastAPI" },
    });
  });

  it("summarizeLesson gọi POST /lessons/{id}/summarize và map key_timestamps", async () => {
    process.env.NEXT_PUBLIC_USE_MOCK = "false";
    mockedPost.mockResolvedValueOnce({
      data: {
        data: {
          summary: "Tóm tắt bài học",
          key_timestamps: [{ label: "Mở đầu", start_time: 0, end_time: 30 }],
          is_cached: true,
          generated_at: "2026-12-24T00:00:00Z",
          summaries_remaining: 8,
          daily_limit: 10,
        },
      },
    });

    const result = await videoService.summarizeLesson("les-01", {
      scope: "full",
      forceRegenerate: true,
    });

    expect(mockedPost).toHaveBeenCalledWith(
      "/lessons/les-01/summarize",
      { scope: "full", force_regenerate: true },
      {}
    );
    expect(result).toEqual({
      summary: "Tóm tắt bài học",
      keyTimestamps: [{ label: "Mở đầu", startTime: 0, endTime: 30 }],
      isCached: true,
      generatedAt: "2026-12-24T00:00:00Z",
      summariesRemaining: 8,
      dailyLimit: 10,
    });
  });
});
