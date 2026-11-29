import { PaginatedResponse } from "@/types/api.types";
import { Question, QuestionListParams, QuestionPayload } from "@/types/question.types";
import {
  mockCreateQuestion,
  mockDeleteQuestion,
  mockGetQuestionById,
  mockGetQuestions,
  mockUpdateQuestion,
} from "./mock/question.mock";

const NOT_CONNECTED_MESSAGE = "Chưa nối API ngân hàng câu hỏi thật.";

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

export const questionService = {
  getQuestions(params?: QuestionListParams): Promise<PaginatedResponse<Question>> {
    if (isQuestionMockEnabled()) return mockGetQuestions(params);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },

  getQuestionById(id: string): Promise<Question> {
    if (isQuestionMockEnabled()) return mockGetQuestionById(id);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },

  createQuestion(payload: QuestionPayload): Promise<Question> {
    if (isQuestionMockEnabled()) return mockCreateQuestion(payload);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },

  updateQuestion(id: string, payload: QuestionPayload): Promise<Question> {
    if (isQuestionMockEnabled()) return mockUpdateQuestion(id, payload);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },

  deleteQuestion(id: string): Promise<void> {
    if (isQuestionMockEnabled()) return mockDeleteQuestion(id);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },
};
