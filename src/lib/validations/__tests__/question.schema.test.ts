import { QuestionFormValues, questionFormSchema } from "../question.schema";

type KeysCase = { label: string; correctKeys: string[] };

function buildQuestion(overrides: Partial<QuestionFormValues> = {}): QuestionFormValues {
  return {
    type: "single_choice",
    content: "Kiểu dữ liệu nào dưới đây là bất biến trong Python?",
    options: [
      { key: "A", content: "List" },
      { key: "B", content: "Tuple" },
      { key: "C", content: "Dict" },
      { key: "D", content: "Set" },
    ],
    correctKeys: ["B"],
    explanation: "",
    difficulty: "easy",
    lessonId: "",
    courseId: "",
    gradingGuide: "",
    ...overrides,
  };
}

function issueAt(values: unknown, path: string) {
  const result = questionFormSchema.safeParse(values);
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path.join(".") === path);
}

describe("questionFormSchema", () => {
  describe("dữ liệu hợp lệ", () => {
    it("chấp nhận câu hỏi đơn lựa chọn", () => {
      expect(questionFormSchema.safeParse(buildQuestion()).success).toBe(true);
    });

    it("chấp nhận câu hỏi đa lựa chọn có từ 2 đáp án đúng", () => {
      const values = buildQuestion({ type: "multiple_choice", correctKeys: ["B", "D"] });
      expect(questionFormSchema.safeParse(values).success).toBe(true);
    });

    it("chấp nhận câu hỏi Đúng / Sai không có phương án", () => {
      const values = buildQuestion({ type: "true_false", options: [], correctKeys: ["FALSE"] });
      expect(questionFormSchema.safeParse(values).success).toBe(true);
    });

    it("chấp nhận câu hỏi tự luận có đáp án mẫu & barem", () => {
      const values = buildQuestion({
        type: "essay",
        options: [],
        correctKeys: [],
        gradingGuide: "Nêu đủ 3 ý chính: bất biến, băm được, dùng làm khóa từ điển.",
      });
      expect(questionFormSchema.safeParse(values).success).toBe(true);
    });
  });

  describe("trắc nghiệm thiếu đáp án đúng", () => {
    it("từ chối đơn lựa chọn khi chưa chọn đáp án đúng", () => {
      const issue = issueAt(buildQuestion({ correctKeys: [] }), "correctKeys");
      expect(issue?.message).toBe("Vui lòng chọn đúng 1 đáp án đúng");
    });

    const invalidSingleCases: KeysCase[] = [
      { label: "chọn nhiều hơn 1 đáp án", correctKeys: ["A", "B"] },
      { label: "chọn khóa ngoài A–D", correctKeys: ["E"] },
    ];
    invalidSingleCases.forEach(({ label, correctKeys }) => {
      it(`từ chối đơn lựa chọn khi ${label}`, () => {
        const issue = issueAt(buildQuestion({ correctKeys }), "correctKeys");
        expect(issue?.message).toBe("Vui lòng chọn đúng 1 đáp án đúng");
      });
    });

    const invalidMultipleCases: KeysCase[] = [
      { label: "chưa chọn đáp án nào", correctKeys: [] },
      { label: "chỉ chọn 1 đáp án", correctKeys: ["A"] },
      { label: "chọn trùng một đáp án", correctKeys: ["A", "A"] },
    ];
    invalidMultipleCases.forEach(({ label, correctKeys }) => {
      it(`từ chối đa lựa chọn khi ${label}`, () => {
        const values = buildQuestion({ type: "multiple_choice", correctKeys });
        expect(issueAt(values, "correctKeys")?.message).toBe(
          "Vui lòng chọn ít nhất 2 đáp án đúng"
        );
      });
    });
  });

  describe("phương án trắc nghiệm", () => {
    it("từ chối phương án trùng nội dung, không phân biệt hoa thường và khoảng trắng", () => {
      const values = buildQuestion({
        options: [
          { key: "A", content: "List" },
          { key: "B", content: "  list " },
          { key: "C", content: "Dict" },
          { key: "D", content: "Set" },
        ],
      });
      expect(issueAt(values, "options.1.content")?.message).toBe(
        "Nội dung phương án bị trùng với phương án khác"
      );
    });

    it("từ chối phương án để trống", () => {
      const values = buildQuestion({
        options: [
          { key: "A", content: "List" },
          { key: "B", content: "Tuple" },
          { key: "C", content: "   " },
          { key: "D", content: "Set" },
        ],
      });
      expect(issueAt(values, "options.2.content")?.message).toBe(
        "Nội dung phương án không được để trống"
      );
    });

    it("từ chối khi có ít hơn 4 phương án", () => {
      const values = buildQuestion({
        options: [
          { key: "A", content: "List" },
          { key: "B", content: "Tuple" },
          { key: "C", content: "Dict" },
        ],
      });
      expect(issueAt(values, "options")?.message).toBe(
        "Câu hỏi trắc nghiệm phải có đủ 4 phương án A–D"
      );
    });

    it("từ chối khi có nhiều hơn 4 phương án", () => {
      const values = buildQuestion({
        options: [
          { key: "A", content: "List" },
          { key: "B", content: "Tuple" },
          { key: "C", content: "Dict" },
          { key: "D", content: "Set" },
          { key: "D", content: "Frozenset" },
        ],
      });
      expect(issueAt(values, "options")?.message).toBe(
        "Câu hỏi trắc nghiệm phải có đủ 4 phương án A–D"
      );
    });
  });

  describe("giới hạn độ dài", () => {
    it("từ chối nội dung rỗng hoặc ngắn hơn giới hạn tối thiểu", () => {
      ["", "   Ngắn   "].forEach((content) => {
        expect(issueAt(buildQuestion({ content }), "content")?.message).toBe(
          "Nội dung câu hỏi phải có ít nhất 10 ký tự"
        );
      });
    });

    it("chấp nhận nội dung đúng bằng giới hạn tối thiểu", () => {
      const values = buildQuestion({ content: "a".repeat(10) });
      expect(questionFormSchema.safeParse(values).success).toBe(true);
    });

    it("chấp nhận nội dung đúng bằng giới hạn tối đa", () => {
      const values = buildQuestion({ content: "a".repeat(2000) });
      expect(questionFormSchema.safeParse(values).success).toBe(true);
    });

    it("từ chối nội dung vượt giới hạn tối đa", () => {
      const values = buildQuestion({ content: "a".repeat(2001) });
      expect(issueAt(values, "content")?.message).toBe(
        "Nội dung câu hỏi không vượt quá 2000 ký tự"
      );
    });

    it("từ chối giải thích vượt giới hạn tối đa", () => {
      const values = buildQuestion({ explanation: "a".repeat(2001) });
      expect(issueAt(values, "explanation")?.message).toBe(
        "Giải thích không vượt quá 2000 ký tự"
      );
    });
  });

  describe("Đúng / Sai", () => {
    const invalidTrueFalseCases: KeysCase[] = [
      { label: "chưa chọn đáp án", correctKeys: [] },
      { label: "giá trị không thuộc TRUE/FALSE", correctKeys: ["MAYBE"] },
      { label: "chọn cả hai", correctKeys: ["TRUE", "FALSE"] },
    ];
    invalidTrueFalseCases.forEach(({ label, correctKeys }) => {
      it(`từ chối khi ${label}`, () => {
        const values = buildQuestion({ type: "true_false", options: [], correctKeys });
        expect(issueAt(values, "correctKeys")?.message).toBe("Vui lòng chọn đáp án đúng");
      });
    });

    it("chấp nhận khi chọn đúng một trong TRUE hoặc FALSE", () => {
      ["TRUE", "FALSE"].forEach((key) => {
        const values = buildQuestion({ type: "true_false", options: [], correctKeys: [key] });
        expect(questionFormSchema.safeParse(values).success).toBe(true);
      });
    });
  });

  describe("tự luận", () => {
    const emptyGuideCases: Array<{ label: string; gradingGuide: string }> = [
      { label: "để trống", gradingGuide: "" },
      { label: "chỉ có khoảng trắng", gradingGuide: "   " },
    ];
    emptyGuideCases.forEach(({ label, gradingGuide }) => {
      it(`từ chối đáp án mẫu & barem ${label}`, () => {
        const values = buildQuestion({ type: "essay", options: [], correctKeys: [], gradingGuide });
        expect(issueAt(values, "gradingGuide")?.message).toBe(
          "Vui lòng nhập đáp án mẫu & barem chấm điểm"
        );
      });
    });

    it("từ chối đáp án mẫu & barem vượt giới hạn tối đa", () => {
      const values = buildQuestion({
        type: "essay",
        options: [],
        correctKeys: [],
        gradingGuide: "a".repeat(2001),
      });
      expect(issueAt(values, "gradingGuide")?.message).toBe(
        "Đáp án mẫu & barem không vượt quá 2000 ký tự"
      );
    });
  });

  describe("loại câu hỏi và độ khó", () => {
    ["fill_blank", ""].forEach((type) => {
      it(`từ chối loại câu hỏi không được hỗ trợ "${type}"`, () => {
        expect(issueAt({ ...buildQuestion(), type }, "type")?.message).toBe(
          "Vui lòng chọn loại câu hỏi"
        );
      });
    });

    it("từ chối độ khó không hợp lệ", () => {
      expect(issueAt({ ...buildQuestion(), difficulty: "extreme" }, "difficulty")?.message).toBe(
        "Vui lòng chọn độ khó"
      );
    });
  });
});
