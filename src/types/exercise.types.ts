import { Question, QUESTION_TYPES, QuestionType } from "@/types/question.types";

export const EXAM_TYPES = ["in_video_quiz", "end_lesson_exam", "end_course_exam"] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  in_video_quiz: "Giữa video",
  end_lesson_exam: "Sau bài học",
  end_course_exam: "Cuối khóa học",
};

export const EXERCISE_STATUSES = ["ACTIVE", "DRAFT"] as const;
export type ExerciseStatus = (typeof EXERCISE_STATUSES)[number];

export const EXERCISE_STATUS_LABELS: Record<ExerciseStatus, string> = {
  ACTIVE: "Hoạt động",
  DRAFT: "Nháp",
};

export interface Exercise {
  id: string;
  title: string;
  examType: ExamType;
  courseId: string;
  courseTitle: string;
  lessonId: string | null;
  lessonTitle: string | null;
  triggerTimestamp: number | null;
  questionCount: number;
  durationMinutes: number;
  passingScore: number;
  maxAttempts: number;
  status: ExerciseStatus;
}

export interface ExerciseListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  examType?: ExamType | "";
  courseId?: string;
  status?: ExerciseStatus | "";
}

export function isExamType(value: string): value is ExamType {
  return (EXAM_TYPES as readonly string[]).includes(value);
}

export function isExerciseStatus(value: string): value is ExerciseStatus {
  return (EXERCISE_STATUSES as readonly string[]).includes(value);
}

export const IN_VIDEO_QUIZ_QUESTION_TYPES: readonly QuestionType[] = ["single_choice", "true_false"];

export type ExerciseQuestionSummary = Pick<
  Question,
  "id" | "type" | "content" | "difficulty" | "lessonTitle"
> & Partial<Pick<Question, "courseId" | "lessonId">>;

export interface ExerciseDetail extends Exercise {
  questions: ExerciseQuestionSummary[];
}

export interface ExercisePayload {
  title: string;
  examType: ExamType;
  courseId: string | null;
  lessonId: string | null;
  triggerTimestamp: number | null;
  durationMinutes: number;
  passingScore: number;
  maxAttempts: number;
  questionIds: string[];
}

export interface BackendExamBody {
  title: string;
  exam_type: ExamType;
  course_id: string | null;
  lesson_id: string | null;
  trigger_timestamp: number | null;
  time_limit: number;
  passing_score: number;
  max_attempts: number;
  question_ids: string[];
}

export function getAllowedQuestionTypes(examType: ExamType): readonly QuestionType[] {
  return examType === "in_video_quiz" ? IN_VIDEO_QUIZ_QUESTION_TYPES : QUESTION_TYPES;
}
