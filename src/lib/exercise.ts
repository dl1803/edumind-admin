import { formatTriggerTimestamp, parseTriggerTimestamp } from "@/lib/triggerTimestamp";
import {
  EXERCISE_DEFAULT_PASSING_SCORE,
  ExerciseFormValues,
} from "@/lib/validations/exercise.schema";
import { ExerciseDetail, ExercisePayload } from "@/types/exercise.types";
import { Difficulty } from "@/types/question.types";

export const DIFFICULTY_TONES: Record<Difficulty, "success" | "warning" | "error"> = {
  easy: "success",
  medium: "warning",
  hard: "error",
};

export function createDefaultExerciseFormValues(): ExerciseFormValues {
  return {
    title: "",
    examType: "end_lesson_exam",
    courseId: "",
    lessonId: "",
    triggerTimestamp: "",
    durationMinutes: 0,
    passingScore: EXERCISE_DEFAULT_PASSING_SCORE,
    maxAttempts: 0,
    questions: [],
  };
}

export function exerciseToFormValues(detail: ExerciseDetail): ExerciseFormValues {
  return {
    title: detail.title,
    examType: detail.examType,
    courseId: detail.courseId,
    lessonId: detail.lessonId ?? "",
    triggerTimestamp:
      detail.triggerTimestamp === null ? "" : formatTriggerTimestamp(detail.triggerTimestamp),
    durationMinutes: detail.durationMinutes,
    passingScore: detail.passingScore,
    maxAttempts: detail.maxAttempts,
    questions: detail.questions,
  };
}

export function formValuesToPayload(values: ExerciseFormValues): ExercisePayload {
  const isCourseLevel = values.examType === "end_course_exam";
  return {
    title: values.title,
    examType: values.examType,
    courseId: values.courseId === "" ? null : values.courseId,
    lessonId: isCourseLevel || values.lessonId === "" ? null : values.lessonId,
    triggerTimestamp:
      values.examType === "in_video_quiz" ? parseTriggerTimestamp(values.triggerTimestamp) : null,
    durationMinutes: values.durationMinutes,
    passingScore: values.passingScore,
    maxAttempts: values.maxAttempts,
    questionIds: values.questions.map((question) => question.id),
  };
}
