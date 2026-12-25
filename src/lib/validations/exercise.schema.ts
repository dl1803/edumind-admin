import { z } from "zod";
import { parseTriggerTimestamp } from "@/lib/triggerTimestamp";
import { EXAM_TYPES, IN_VIDEO_QUIZ_QUESTION_TYPES } from "@/types/exercise.types";
import { DIFFICULTIES, QUESTION_TYPES } from "@/types/question.types";

export const EXERCISE_TITLE_MIN = 5;
export const EXERCISE_TITLE_MAX = 200;
export const EXERCISE_DURATION_MAX = 180;
export const EXERCISE_PASSING_SCORE_MIN = 1;
export const EXERCISE_PASSING_SCORE_MAX = 100;
export const EXERCISE_DEFAULT_PASSING_SCORE = 80;

const PASSING_SCORE_MESSAGE = "Điểm đạt phải từ 1 đến 100%";
const DURATION_MESSAGE = "Thời gian không hợp lệ";
const MAX_ATTEMPTS_MESSAGE = "Số lần làm tối đa không hợp lệ";

const exerciseQuestionSchema = z.object({
  id: z.string(),
  type: z.enum(QUESTION_TYPES),
  content: z.string(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  courseId: z.string().nullish(),
  lessonId: z.string().nullish(),
  lessonTitle: z.string().nullable(),
});

export const exerciseFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Tên bài tập không được để trống")
      .min(EXERCISE_TITLE_MIN, `Tên bài tập phải có ít nhất ${EXERCISE_TITLE_MIN} ký tự`)
      .max(EXERCISE_TITLE_MAX, `Tên bài tập không vượt quá ${EXERCISE_TITLE_MAX} ký tự`),
    examType: z.enum(EXAM_TYPES, {
      errorMap: () => ({ message: "Vui lòng chọn vị trí gắn bài tập" }),
    }),
    courseId: z.string(),
    lessonId: z.string(),
    triggerTimestamp: z.string(),
    durationMinutes: z
      .number({ invalid_type_error: DURATION_MESSAGE })
      .int(DURATION_MESSAGE)
      .min(0, DURATION_MESSAGE)
      .max(EXERCISE_DURATION_MAX, DURATION_MESSAGE),
    passingScore: z
      .number({ invalid_type_error: PASSING_SCORE_MESSAGE })
      .int(PASSING_SCORE_MESSAGE)
      .min(EXERCISE_PASSING_SCORE_MIN, PASSING_SCORE_MESSAGE)
      .max(EXERCISE_PASSING_SCORE_MAX, PASSING_SCORE_MESSAGE),
    maxAttempts: z
      .number({ invalid_type_error: MAX_ATTEMPTS_MESSAGE })
      .int(MAX_ATTEMPTS_MESSAGE)
      .min(0, MAX_ATTEMPTS_MESSAGE),
    questions: z.array(exerciseQuestionSchema).min(1, "Bài tập phải có ít nhất 1 câu hỏi"),
  })
  .superRefine((values, ctx) => {
    if (values.examType === "end_course_exam") {
      if (values.courseId === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["courseId"],
          message: "Vui lòng chọn khóa học áp dụng bài kiểm tra",
        });
      }
    } else if (values.lessonId === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lessonId"],
        message: "Vui lòng chọn bài giảng",
      });
    }

    if (values.examType === "in_video_quiz") {
      if (values.triggerTimestamp.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["triggerTimestamp"],
          message: "Vui lòng nhập mốc thời gian dừng video",
        });
      } else if (parseTriggerTimestamp(values.triggerTimestamp) === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["triggerTimestamp"],
          message: "Mốc thời gian không hợp lệ (ví dụ: 04:35 hoặc 275s)",
        });
      }
    }

    const ids = values.questions.map((question) => question.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["questions"],
        message: "Bài tập có câu hỏi bị trùng",
      });
    }

    if (
      values.examType === "in_video_quiz" &&
      values.questions.some((question) => !IN_VIDEO_QUIZ_QUESTION_TYPES.includes(question.type))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["questions"],
        message: "Quiz giữa video chỉ hỗ trợ câu hỏi Đơn lựa chọn và Đúng / Sai",
      });
    }
  });

export type ExerciseFormValues = z.infer<typeof exerciseFormSchema>;
