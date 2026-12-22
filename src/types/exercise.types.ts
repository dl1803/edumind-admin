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
  attemptsCount?: number;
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
  "id" | "type" | "content" | "lessonTitle"
> & Partial<Pick<Question, "difficulty" | "courseId" | "lessonId">>;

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

export interface BackendExamListItem {
  id: string;
  title: string;
  lesson_id?: string | null;
  lesson_title?: string | null;
  course_id?: string | null;
  course_title?: string | null;
  exam_type: ExamType;
  trigger_timestamp?: number | null;
  time_limit: number;
  passing_score: number;
  max_attempts: number;
  total_questions?: number;
  attempts_count?: number;
  created_at: string;
  updated_at: string;
}

export interface BackendExamListResponse {
  data: BackendExamListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface BackendExamQuestionItem {
  question_id: string;
  order: number;
  points: number;
  type: QuestionType;
  content: string;
  theory_timestamp?: number | null;
}

export interface BackendExamDetail {
  id: string;
  title: string;
  lesson_id?: string | null;
  course_id?: string | null;
  exam_type: ExamType;
  trigger_timestamp?: number | null;
  time_limit: number;
  passing_score: number;
  max_attempts: number;
  questions?: BackendExamQuestionItem[];
  total_questions?: number;
  created_at: string;
  updated_at: string;
}

export interface BackendExamDeleteResponse {
  message: string;
  exam_id: string;
}

export function getAllowedQuestionTypes(examType: ExamType): readonly QuestionType[] {
  return examType === "in_video_quiz" ? IN_VIDEO_QUIZ_QUESTION_TYPES : QUESTION_TYPES;
}
