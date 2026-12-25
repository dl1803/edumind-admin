import { mapAiAnalytics, mapLearningAnalytics, mapTopAiQuestions, toDateParams } from "../report.service";

describe("Báo cáo hành vi học tập", () => {
  it("giữ các danh sách rỗng và trả về null khi chưa có tỷ lệ quay lại học", () => {
    expect(mapLearningAnalytics({
      completion_rate: [],
      avg_watch_duration: [],
      top_lessons: [],
      high_dropout_lessons: [],
      daily_study_time: [],
    })).toEqual({
      completionRate: [],
      avgWatchDuration: [],
      topLessons: [],
      highDropoutLessons: [],
      dailyStudyTime: [],
      retentionRate: null,
    });
  });

  it("chuyển đúng tên và giá trị của sáu nhóm dữ liệu học tập", () => {
    const report = mapLearningAnalytics({
      completion_rate: [{ course_title: "Kotlin", rate: 68.4 }],
      avg_watch_duration: [{ course_title: "Kotlin", minutes: 32 }],
      top_lessons: [{ lesson_title: "Hàm", course_title: "Kotlin", views: 1288 }],
      high_dropout_lessons: [{
        lesson_id: "lesson-2", lesson_title: "Lớp", course_title: "Kotlin",
        dropout_rate: 57.5, avg_watch_percent: 41.2,
      }],
      daily_study_time: [{ date: "2026-12-15", hours: 12.5 }],
      retention_rate: 74.5,
    });

    expect(report).toEqual({
      completionRate: [{ courseTitle: "Kotlin", rate: 68.4 }],
      avgWatchDuration: [{ courseTitle: "Kotlin", minutes: 32 }],
      topLessons: [{ lessonTitle: "Hàm", courseTitle: "Kotlin", views: 1288 }],
      highDropoutLessons: [{
        lessonId: "lesson-2", lessonTitle: "Lớp", courseTitle: "Kotlin",
        dropoutRate: 57.5, avgWatchPercent: 41.2,
      }],
      dailyStudyTime: [{ date: "2026-12-15", hours: 12.5 }],
      retentionRate: 74.5,
    });
  });
});

describe("Thống kê trợ giảng AI", () => {
  it("dùng 0 cho các chỉ số thiếu và mảng rỗng cho biểu đồ thiếu dữ liệu", () => {
    expect(mapAiAnalytics({})).toEqual({
      totalQuestions: 0,
      questionsToday: 0,
      avgResponseTimeSec: 0,
      satisfactionRate: 0,
      dailyChart: [],
      byLessonChart: [],
    });
  });

  it("giữ thời điểm bắt đầu và kết thúc của từng đoạn trích dẫn", () => {
    const questions = mapTopAiQuestions([{
      sources: [
        { text: "Định nghĩa", start_time: 12.5, end_time: 21 },
        { text: "Ví dụ", start_time: 45, end_time: 68.5 },
      ],
    }]);
    expect(questions[0].sources).toEqual([
      { text: "Định nghĩa", startTime: 12.5, endTime: 21 },
      { text: "Ví dụ", startTime: 45, endTime: 68.5 },
    ]);
  });

  it("báo lỗi khi danh sách câu hỏi phổ biến là null", () => {
    expect(() => mapTopAiQuestions(null)).toThrow(/câu hỏi AI phổ biến/);
  });
});

describe("Khoảng ngày của báo cáo", () => {
  it("bỏ cả hai tham số ngày khi chọn toàn bộ thời gian", () => {
    expect(toDateParams("all")).toEqual({});
  });

  it("trả về bảy ngày tính cả ngày cuối theo định dạng năm-tháng-ngày", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 15, 12));
    try {
      expect(toDateParams("7d")).toEqual({ date_from: "2026-12-09", date_to: "2026-12-15" });
    } finally {
      jest.useRealTimers();
    }
  });
});
