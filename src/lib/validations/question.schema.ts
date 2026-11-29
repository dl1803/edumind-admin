import { z } from "zod";
import { DIFFICULTIES, OPTION_KEYS, QUESTION_TYPES } from "@/types/question.types";

export const QUESTION_CONTENT_MIN = 10;
export const QUESTION_CONTENT_MAX = 2000;
export const QUESTION_EXPLANATION_MAX = 2000;
export const QUESTION_GRADING_GUIDE_MAX = 2000;
export const MULTIPLE_CHOICE_MIN_CORRECT = 2;

export const questionFormSchema = z
  .object({
    type: z.enum(QUESTION_TYPES, {
      errorMap: () => ({ message: "Vui lòng chọn loại câu hỏi" }),
    }),
    content: z
      .string()
      .trim()
      .min(QUESTION_CONTENT_MIN, `Nội dung câu hỏi phải có ít nhất ${QUESTION_CONTENT_MIN} ký tự`)
      .max(QUESTION_CONTENT_MAX, `Nội dung câu hỏi không vượt quá ${QUESTION_CONTENT_MAX} ký tự`),
    options: z.array(
      z.object({
        key: z.enum(OPTION_KEYS),
        content: z.string(),
      })
    ),
    correctKeys: z.array(z.string()),
    explanation: z
      .string()
      .trim()
      .max(QUESTION_EXPLANATION_MAX, `Giải thích không vượt quá ${QUESTION_EXPLANATION_MAX} ký tự`),
    difficulty: z.enum(DIFFICULTIES, {
      errorMap: () => ({ message: "Vui lòng chọn độ khó" }),
    }),
    lessonId: z.string(),
    courseId: z.string(),
    gradingGuide: z
      .string()
      .trim()
      .max(
        QUESTION_GRADING_GUIDE_MAX,
        `Đáp án mẫu & barem không vượt quá ${QUESTION_GRADING_GUIDE_MAX} ký tự`
      ),
  })
  .superRefine((values, ctx) => {
    if (values.type === "single_choice" || values.type === "multiple_choice") {
      if (values.options.length !== OPTION_KEYS.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options"],
          message: "Câu hỏi trắc nghiệm phải có đủ 4 phương án A–D",
        });
      }

      const seen = new Set<string>();
      values.options.forEach((option, index) => {
        const normalized = option.content.trim().toLowerCase();
        if (normalized === "") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["options", index, "content"],
            message: "Nội dung phương án không được để trống",
          });
          return;
        }
        if (seen.has(normalized)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["options", index, "content"],
            message: "Nội dung phương án bị trùng với phương án khác",
          });
          return;
        }
        seen.add(normalized);
      });

      const validChoiceKeys = new Set<string>(OPTION_KEYS);
      const uniqueCorrectKeys = new Set(values.correctKeys);
      const hasValidChoiceKeys =
        uniqueCorrectKeys.size === values.correctKeys.length &&
        values.correctKeys.every((key) => validChoiceKeys.has(key));

      if (values.type === "single_choice" && (!hasValidChoiceKeys || values.correctKeys.length !== 1)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correctKeys"],
          message: "Vui lòng chọn đúng 1 đáp án đúng",
        });
      }

      if (
        values.type === "multiple_choice" &&
        (!hasValidChoiceKeys || values.correctKeys.length < MULTIPLE_CHOICE_MIN_CORRECT)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correctKeys"],
          message: `Vui lòng chọn ít nhất ${MULTIPLE_CHOICE_MIN_CORRECT} đáp án đúng`,
        });
      }
    }

    if (
      values.type === "true_false" &&
      !(values.correctKeys.length === 1 && ["TRUE", "FALSE"].includes(values.correctKeys[0]))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctKeys"],
        message: "Vui lòng chọn đáp án đúng",
      });
    }

    if (values.type === "essay" && values.gradingGuide === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["gradingGuide"],
        message: "Vui lòng nhập đáp án mẫu & barem chấm điểm",
      });
    }
  });

export type QuestionFormValues = z.infer<typeof questionFormSchema>;
