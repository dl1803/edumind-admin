import { apiClient } from "../api-client";
import { questionService } from "../question.service";
import { questionToFormValues } from "@/lib/question";

jest.mock("../api-client", () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.Mock;

describe("questionService & true_false form mapping", () => {
  const originalMock = process.env.NEXT_PUBLIC_USE_MOCK;
  const originalQuestionMock = process.env.NEXT_PUBLIC_USE_MOCK_QUESTION;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_USE_MOCK = "false";
    process.env.NEXT_PUBLIC_USE_MOCK_QUESTION = "false";
    mockedGet.mockReset();
  });

  afterAll(() => {
    process.env.NEXT_PUBLIC_USE_MOCK = originalMock;
    process.env.NEXT_PUBLIC_USE_MOCK_QUESTION = originalQuestionMock;
  });

  it("getQuestionById gọi trực tiếp 1 request /admin/questions/{id}", async () => {
    mockedGet.mockResolvedValueOnce({
      data: {
        id: "q-tf-1",
        type: "true_false",
        content: "PostgreSQL hỗ trợ ACID?",
        options: [
          { key: "A", content: "Đúng" },
          { key: "B", content: "Sai" },
        ],
        correct_answer: "A",
        explanation: null,
        difficulty: "easy",
        lesson_id: "les-1",
        course_id: "crs-1",
        created_at: "2026-12-21T00:00:00Z",
      },
    });

    const question = await questionService.getQuestionById("q-tf-1");
    expect(mockedGet).toHaveBeenCalledTimes(1);
    expect(mockedGet).toHaveBeenCalledWith("/admin/questions/q-tf-1", {});
    expect(question.correctAnswer).toBe("A");

    const formValues = questionToFormValues(question);
    expect(formValues.correctKeys).toEqual(["TRUE"]);
  });

  it("questionToFormValues chuẩn hóa đáp án B thành FALSE cho câu true_false", () => {
    const values = questionToFormValues({
      id: "q-tf-2",
      type: "true_false",
      content: "NULL bằng chuỗi rỗng?",
      options: [],
      correctAnswer: "B",
      explanation: null,
      difficulty: "easy",
      lessonId: null,
      lessonTitle: null,
      courseId: null,
      createdAt: "2026-12-21T00:00:00Z",
    });
    expect(values.correctKeys).toEqual(["FALSE"]);
  });

  it("getQuestionById trả thông báo rõ khi BE trả 404", async () => {
    mockedGet.mockRejectedValueOnce({
      response: { status: 404, data: { error: { message: "Câu hỏi không tồn tại." } } },
    });
    await expect(questionService.getQuestionById("missing")).rejects.toThrow("Câu hỏi không tồn tại.");
  });
});
