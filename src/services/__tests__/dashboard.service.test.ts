import type { VideoPipeline } from "@/types/video.types";
import { mapDashboardSummary, mapPipelineItem } from "../dashboard.service";

describe("Tổng hợp số liệu trang Tổng quan", () => {
  const cards = {
    revenue: { value: 2500000 },
    students: { value: 120 },
    video_pipeline: { value: 3 },
  };

  it("hiển thị đủ bốn chỉ số, đổi ngày sang dạng ngày/tháng và làm tròn doanh thu trung bình", () => {
    const summary = mapDashboardSummary({
      ...cards,
      ai_questions: { value: 18 },
      revenue_chart: [
        { date: "2026-12-14", value: 1000000 },
        { date: "2026-12-15", value: 1500001 },
      ],
    });

    expect(summary.kpis.map((item) => item.key)).toEqual(["revenue", "students", "ai_questions", "videos"]);
    expect(summary.revenueTrend).toEqual({
      data: [
        { date: "14/12", revenue: 1000000 },
        { date: "15/12", revenue: 1500001 },
      ],
      averagePerDay: 1250001,
    });
  });

  it("giữ chiều giảm và làm tròn độ lớn của mức thay đổi đến một chữ số thập phân", () => {
    const { kpis } = mapDashboardSummary({ students: { trend: "down", change_percent: -3.25 } });
    expect(kpis[0]).toMatchObject({ isPositive: false, deltaPercent: 3.3 });
  });

  it("giữ ba chỉ số còn lại khi thiếu số câu hỏi AI", () => {
    expect(mapDashboardSummary(cards).kpis.map((item) => item.key)).toEqual(["revenue", "students", "videos"]);
  });

  it("báo lỗi khi phản hồi là null", () => {
    expect(() => mapDashboardSummary(null)).toThrow(/không đúng định dạng/);
  });

  it("báo lỗi khi phản hồi không có chỉ số nào", () => {
    expect(() => mapDashboardSummary({ revenue_chart: [] })).toThrow(/không có chỉ số/);
  });
});

describe("Tiến trình xử lý video trên trang Tổng quan", () => {
  const metadata = { errorMessage: null, startedAt: null, completedAt: null };
  const video = { videoId: "video-1", lessonId: "lesson-1", lessonTitle: "Nhập môn", ...metadata };
  const completed = { ...metadata, status: "completed", progress: 100 } as const;
  const firstSteps: VideoPipeline["steps"] = [
    { step: "upload", ...completed },
    { step: "transcode", ...completed },
  ];

  it("đạt 100% khi hoàn tất cả bốn bước", () => {
    const item = mapPipelineItem({
      ...video,
      overallStatus: "completed",
      steps: [...firstSteps, { step: "transcribe", ...completed }, { step: "index", ...completed }],
    });
    expect(item).toMatchObject({ progressPercent: 100, status: "completed" });
  });

  it("hiển thị đúng bước tạo phụ đề đang chạy ở mức 50%", () => {
    const item = mapPipelineItem({
      ...video,
      overallStatus: "processing",
      steps: [...firstSteps, { ...metadata, step: "transcribe", status: "processing", progress: 50 }],
    });
    expect(item).toMatchObject({ stages: { stt: "running" }, stageName: "Tạo phụ đề", progressPercent: 63 });
  });

  it("hiển thị lỗi khi tiến trình thất bại ở bước tạo phụ đề", () => {
    const item = mapPipelineItem({
      ...video,
      overallStatus: "failed",
      steps: [...firstSteps, { ...metadata, step: "transcribe", status: "failed", progress: null }],
    });
    expect(item).toMatchObject({ status: "error", stages: { stt: "error" } });
  });
});
