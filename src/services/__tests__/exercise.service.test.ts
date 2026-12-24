import { apiClient } from "../api-client";
import { exerciseService } from "../exercise.service";

jest.mock("../api-client", () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedDelete = apiClient.delete as jest.Mock;

describe("exerciseService (real API)", () => {
  const originalMock = process.env.NEXT_PUBLIC_USE_MOCK;
  const originalExerciseMock = process.env.NEXT_PUBLIC_USE_MOCK_EXERCISE;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_USE_MOCK = "false";
    process.env.NEXT_PUBLIC_USE_MOCK_EXERCISE = "false";
    mockedGet.mockReset();
    mockedDelete.mockReset();
  });

  afterAll(() => {
    process.env.NEXT_PUBLIC_USE_MOCK = originalMock;
    process.env.NEXT_PUBLIC_USE_MOCK_EXERCISE = originalExerciseMock;
  });

  it("getExercises gửi đúng query params và map danh sách bài tập", async () => {
    mockedGet.mockResolvedValueOnce({
      data: {
        data: [
          {
            id: "ex-1",
            title: "Bài tập SQL",
            lesson_id: "les-1",
            lesson_title: "Khái niệm cốt lõi",
            course_id: "crs-1",
            course_title: "FastAPI Thực Chiến",
            exam_type: "end_lesson_exam",
            trigger_timestamp: null,
            time_limit: 15,
            passing_score: 70,
            max_attempts: 3,
            total_questions: 5,
            attempts_count: 2,
            created_at: "2026-12-16T00:00:00Z",
            updated_at: "2026-12-16T00:00:00Z",
          },
        ],
        total: 1,
        page: 2,
        page_size: 10,
        total_pages: 1,
      },
    });

    const result = await exerciseService.getExercises({
      page: 2,
      pageSize: 10,
      examType: "end_lesson_exam",
      courseId: "crs-1",
      search: "  SQL  ",
    });

    expect(mockedGet).toHaveBeenCalledWith("/admin/exams", {
      params: {
        page: 2,
        page_size: 10,
        exam_type: "end_lesson_exam",
        course_id: "crs-1",
        search: "SQL",
      },
    });
    expect(result.items[0]).toMatchObject({
      id: "ex-1",
      title: "Bài tập SQL",
      questionCount: 5,
      durationMinutes: 15,
      attemptsCount: 2,
      status: "ACTIVE",
    });
  });

  it("getExercises báo lỗi khi payload không đúng định dạng", async () => {
    mockedGet.mockResolvedValueOnce({ data: {} });
    await expect(exerciseService.getExercises()).rejects.toThrow(/không đúng định dạng/);
  });

  it("getExerciseById sắp xếp câu hỏi theo order", async () => {
    mockedGet.mockResolvedValueOnce({
      data: {
        id: "ex-2",
        title: "Quiz giữa video",
        lesson_id: "les-2",
        course_id: "crs-2",
        exam_type: "in_video_quiz",
        trigger_timestamp: 90,
        time_limit: 0,
        passing_score: 50,
        max_attempts: 0,
        total_questions: 2,
        questions: [
          { question_id: "q-2", order: 2, points: 1, type: "true_false", content: "Câu 2" },
          { question_id: "q-1", order: 1, points: 1, type: "single_choice", content: "Câu 1" },
        ],
        created_at: "2026-12-16T00:00:00Z",
        updated_at: "2026-12-16T00:00:00Z",
      },
    });

    const detail = await exerciseService.getExerciseById("ex-2");
    expect(mockedGet).toHaveBeenCalledWith("/admin/exams/ex-2", {});
    expect(detail.questions.map((q) => q.id)).toEqual(["q-1", "q-2"]);
  });

  it("deleteExercise gọi DELETE /admin/exams/{id} và lan truyền lỗi 409", async () => {
    mockedDelete.mockResolvedValueOnce({ data: { message: "OK", exam_id: "ex-1" } });
    await expect(exerciseService.deleteExercise("ex-1")).resolves.toBeUndefined();
    expect(mockedDelete).toHaveBeenCalledWith("/admin/exams/ex-1");

    const conflictErr = { response: { status: 409, data: { error: { code: "EXAM_HAS_ATTEMPTS" } } } };
    mockedDelete.mockRejectedValueOnce(conflictErr);
    await expect(exerciseService.deleteExercise("ex-2")).rejects.toBe(conflictErr);
  });
});
