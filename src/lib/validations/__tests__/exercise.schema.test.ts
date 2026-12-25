import { ExerciseFormValues, exerciseFormSchema } from "../exercise.schema";

function buildExercise(overrides: Partial<ExerciseFormValues> = {}): ExerciseFormValues {
  return {
    title: "Bài tập cuối bài: Biến và kiểu dữ liệu",
    examType: "end_lesson_exam",
    courseId: "course-1",
    lessonId: "lesson-1",
    triggerTimestamp: "",
    durationMinutes: 15,
    passingScore: 80,
    maxAttempts: 3,
    questions: [
      {
        id: "question-1",
        type: "single_choice",
        content: "Kiểu dữ liệu nào dưới đây là bất biến trong Python?",
        difficulty: "easy",
        lessonTitle: null,
      },
    ],
    ...overrides,
  };
}

function issueAt(values: unknown, path: string) {
  const result = exerciseFormSchema.safeParse(values);
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path.join(".") === path);
}

describe("exerciseFormSchema", () => {
  it("chấp nhận bài tập hợp lệ", () => {
    expect(exerciseFormSchema.safeParse(buildExercise()).success).toBe(true);
  });

  describe("tên bài tập", () => {
    it("từ chối khi để trống", () => {
      expect(issueAt(buildExercise({ title: "   " }), "title")?.message).toBe(
        "Tên bài tập không được để trống"
      );
    });

    it("từ chối khi ngắn hơn 5 ký tự", () => {
      expect(issueAt(buildExercise({ title: "Test" }), "title")?.message).toBe(
        "Tên bài tập phải có ít nhất 5 ký tự"
      );
    });

    it("từ chối khi vượt quá 200 ký tự", () => {
      expect(issueAt(buildExercise({ title: "a".repeat(201) }), "title")?.message).toBe(
        "Tên bài tập không vượt quá 200 ký tự"
      );
    });
  });

  describe("thời gian làm bài", () => {
    it.each([0, 1, 180])("chấp nhận %p phút", (durationMinutes) => {
      expect(
        exerciseFormSchema.safeParse(buildExercise({ durationMinutes })).success
      ).toBe(true);
    });

    it.each([-1, 181, 1.5])("từ chối %p phút", (durationMinutes) => {
      expect(issueAt(buildExercise({ durationMinutes }), "durationMinutes")?.message).toBe(
        "Thời gian không hợp lệ"
      );
    });
  });

  describe("điểm đạt", () => {
    it.each([1, 80, 100])("chấp nhận %p%%", (passingScore) => {
      expect(
        exerciseFormSchema.safeParse(buildExercise({ passingScore })).success
      ).toBe(true);
    });

    it.each([-1, 101, 150, 79.5])("từ chối %p%%", (passingScore) => {
      expect(issueAt(buildExercise({ passingScore }), "passingScore")?.message).toBe(
        "Điểm đạt phải từ 1 đến 100%"
      );
    });
  });

  describe("số lần làm tối đa", () => {
    it("chấp nhận 0 lần (không giới hạn)", () => {
      expect(exerciseFormSchema.safeParse(buildExercise({ maxAttempts: 0 })).success).toBe(true);
    });

    it.each([-1, 1.5])("từ chối %p lần", (maxAttempts) => {
      expect(issueAt(buildExercise({ maxAttempts }), "maxAttempts")?.message).toBe(
        "Số lần làm tối đa không hợp lệ"
      );
    });
  });

  describe("danh sách câu hỏi", () => {
    it("từ chối bài tập không có câu hỏi nào", () => {
      expect(issueAt(buildExercise({ questions: [] }), "questions")?.message).toBe(
        "Bài tập phải có ít nhất 1 câu hỏi"
      );
    });
  });
});
