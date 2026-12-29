export const QUESTION_TYPES = ["single_choice", "multiple_choice", "true_false", "essay"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const OPTION_KEYS = ["A", "B", "C", "D"] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single_choice: "Đơn lựa chọn",
  multiple_choice: "Đa lựa chọn",
  true_false: "Đúng / Sai",
  essay: "Tự luận",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Dễ",
  medium: "Trung bình",
  hard: "Khó",
};

export interface QuestionOption {
  key: OptionKey;
  content: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  content: string;
  options: QuestionOption[];
  correctAnswer: string | string[] | null;
  explanation: string | null;
  difficulty: Difficulty;
  lessonId: string | null;
  lessonTitle: string | null;
  courseId: string | null;
  theoryTimestamp?: number | null;
  createdAt: string | null;
}

export type QuestionPayload = Omit<Question, "id" | "lessonTitle" | "createdAt">;

export interface QuestionListParams {
  page?: number;
  pageSize?: number;
  type?: QuestionType | "";
  difficulty?: Difficulty | "";
  lessonId?: string;
  search?: string;
}

export interface BackendQuestionOption {
  key: string;
  content: string;
}

export interface BackendQuestionItem {
  id: string;
  type: QuestionType;
  content: string;
  options?: BackendQuestionOption[];
  correct_answer?: string | string[] | null;
  explanation?: string | null;
  difficulty: Difficulty;
  lesson_id?: string | null;
  course_id?: string | null;
  theory_timestamp?: number | null;
  created_at: string;
}

export interface BackendQuestionListResponse {
  data: BackendQuestionItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface BackendQuestionBody {
  type: QuestionType;
  content: string;
  options?: QuestionOption[];
  correct_answer: string | string[] | null;
  explanation: string | null;
  difficulty: Difficulty;
  lesson_id: string | null;
  theory_timestamp?: number | null;
}

export function isQuestionType(value: string): value is QuestionType {
  return (QUESTION_TYPES as readonly string[]).includes(value);
}

export function isDifficulty(value: string): value is Difficulty {
  return (DIFFICULTIES as readonly string[]).includes(value);
}

export function createEmptyOptions(): QuestionOption[] {
  return OPTION_KEYS.map((key) => ({ key, content: "" }));
}
