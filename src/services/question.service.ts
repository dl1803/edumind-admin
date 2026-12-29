import { APP_CONFIG } from "@/lib/constants";
import { unwrapBody } from "@/lib/unwrap";
import { PaginatedResponse } from "@/types/api.types";
import {
  BackendQuestionBody,
  BackendQuestionItem,
  BackendQuestionListResponse,
  OPTION_KEYS,
  OptionKey,
  Question,
  QuestionListParams,
  QuestionOption,
  QuestionPayload,
} from "@/types/question.types";
import { apiClient } from "./api-client";
import {
  mockCreateQuestion,
  mockDeleteQuestion,
  mockGetQuestionById,
  mockGetQuestions,
  mockUpdateQuestion,
} from "./mock/question.mock";

const QUESTION_NOT_FOUND_MESSAGE = "Câu hỏi không tồn tại.";
const INVALID_LIST_MESSAGE = "Dữ liệu danh sách câu hỏi không hợp lệ.";
const TRUE_FALSE_OPTIONS: QuestionOption[] = [
  { key: "A", content: "Đúng" },
  { key: "B", content: "Sai" },
];

export interface QuestionApiError {
  status?: number;
  code?: string;
  message?: string;
}

export function isQuestionMockEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_USE_MOCK_QUESTION !== undefined) {
    return process.env.NEXT_PUBLIC_USE_MOCK_QUESTION === "true";
  }
  return process.env.NEXT_PUBLIC_USE_MOCK === "true";
}

export function parseQuestionApiError(error: unknown): QuestionApiError {
  if (!error || typeof error !== "object") return {};
  const candidate = error as {
    message?: unknown;
    response?: { status?: unknown; data?: { error?: { code?: unknown; message?: unknown } } };
  };
  const body = candidate.response?.data?.error;
  return {
    status: typeof candidate.response?.status === "number" ? candidate.response.status : undefined,
    code: typeof body?.code === "string" ? body.code : undefined,
    message:
      typeof body?.message === "string"
        ? body.message
        : typeof candidate.message === "string"
        ? candidate.message
        : undefined,
  };
}

function isOptionKey(value: string): value is OptionKey {
  return (OPTION_KEYS as readonly string[]).includes(value);
}

export function mapBackendQuestion(raw: BackendQuestionItem): Question {
  const isChoice = raw.type === "single_choice" || raw.type === "multiple_choice";
  return {
    id: raw.id,
    type: raw.type,
    content: raw.content,
    options: isChoice
      ? (raw.options ?? []).flatMap((option) =>
          isOptionKey(option.key) ? [{ key: option.key, content: option.content }] : []
        )
      : [],
    correctAnswer: raw.correct_answer ?? null,
    explanation: raw.explanation ?? null,
    difficulty: raw.difficulty,
    lessonId: raw.lesson_id ?? null,
    lessonTitle: null,
    courseId: raw.course_id ?? null,
    theoryTimestamp: raw.theory_timestamp ?? null,
    createdAt: raw.created_at,
  };
}

export function mapQuestionToBackendBody(payload: QuestionPayload): BackendQuestionBody {
  const base = {
    type: payload.type,
    content: payload.content,
    explanation: payload.explanation,
    difficulty: payload.difficulty,
    lesson_id: payload.lessonId,
    ...(payload.theoryTimestamp !== undefined ? { theory_timestamp: payload.theoryTimestamp } : {}),
  };
  if (payload.type === "essay") {
    return { ...base, correct_answer: null };
  }
  if (payload.type === "true_false") {
    return { ...base, options: TRUE_FALSE_OPTIONS, correct_answer: payload.correctAnswer };
  }
  return { ...base, options: payload.options, correct_answer: payload.correctAnswer };
}

async function fetchQuestionPage(params: QuestionListParams, signal?: AbortSignal): Promise<PaginatedResponse<Question>> {
  const search = params.search?.trim();
  const response = await apiClient.get<BackendQuestionListResponse>("/admin/questions", {
    ...(signal && { signal }),
    params: {
      page: params.page ?? 1,
      page_size: params.pageSize ?? APP_CONFIG.DEFAULT_PAGE_SIZE,
      ...(params.type ? { type: params.type } : {}),
      ...(params.difficulty ? { difficulty: params.difficulty } : {}),
      ...(params.lessonId ? { lesson_id: params.lessonId } : {}),
      ...(search ? { search } : {}),
    },
  });
  const body = response.data;
  if (!body || !Array.isArray(body.data)) {
    throw new Error(INVALID_LIST_MESSAGE);
  }
  return {
    items: body.data.map(mapBackendQuestion),
    total: body.total,
    page: body.page,
    pageSize: body.page_size,
    totalPages: body.total_pages,
  };
}

export const questionService = {
  async getQuestions(params?: QuestionListParams): Promise<PaginatedResponse<Question>> {
    if (isQuestionMockEnabled()) return mockGetQuestions(params);
    return fetchQuestionPage(params ?? {});
  },

  async getQuestionById(id: string, signal?: AbortSignal): Promise<Question> {
    if (isQuestionMockEnabled()) return mockGetQuestionById(id);
    try {
      const response = await apiClient.get<BackendQuestionItem | { data: BackendQuestionItem }>(
        `/admin/questions/${encodeURIComponent(id)}`,
        { ...(signal && { signal }) }
      );
      return mapBackendQuestion(unwrapBody<BackendQuestionItem>(response.data, "id"));
    } catch (error) {
      const info = parseQuestionApiError(error);
      if (info.status === 404) {
        throw new Error(info.message || QUESTION_NOT_FOUND_MESSAGE);
      }
      throw error;
    }
  },

  async createQuestion(payload: QuestionPayload): Promise<Question> {
    if (isQuestionMockEnabled()) return mockCreateQuestion(payload);
    const response = await apiClient.post<BackendQuestionItem>(
      "/admin/questions",
      mapQuestionToBackendBody(payload)
    );
    return mapBackendQuestion(response.data);
  },

  async updateQuestion(id: string, payload: QuestionPayload): Promise<Question> {
    if (isQuestionMockEnabled()) return mockUpdateQuestion(id, payload);
    const response = await apiClient.put<BackendQuestionItem>(
      `/admin/questions/${encodeURIComponent(id)}`,
      mapQuestionToBackendBody(payload)
    );
    return mapBackendQuestion(response.data);
  },

  async deleteQuestion(id: string): Promise<void> {
    if (isQuestionMockEnabled()) return mockDeleteQuestion(id);
    await apiClient.delete(`/admin/questions/${encodeURIComponent(id)}`);
  },
};
