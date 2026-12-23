import { APP_CONFIG } from "@/lib/constants";
import { PaginatedResponse } from "@/types/api.types";
import {
  BackendExamBody,
  BackendExamDeleteResponse,
  BackendExamDetail,
  BackendExamListItem,
  BackendExamListResponse,
  Exercise,
  ExerciseDetail,
  ExerciseListParams,
  ExercisePayload,
} from "@/types/exercise.types";
import { apiClient } from "./api-client";
import {
  mockCreateExercise,
  mockDeleteExercise,
  mockGetExerciseById,
  mockGetExercises,
  mockUpdateExercise,
} from "./mock/exercise.mock";
import { parseQuestionApiError } from "./question.service";

const INVALID_LIST_MESSAGE = "Phản hồi danh sách bài tập không đúng định dạng hợp đồng.";

export function isExerciseMockEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_USE_MOCK_EXERCISE !== undefined) {
    return process.env.NEXT_PUBLIC_USE_MOCK_EXERCISE === "true";
  }
  return process.env.NEXT_PUBLIC_USE_MOCK === "true";
}

export const parseExerciseApiError = parseQuestionApiError;

function toBackendExamBody(payload: ExercisePayload): BackendExamBody {
  return {
    title: payload.title,
    exam_type: payload.examType,
    course_id: payload.courseId,
    lesson_id: payload.lessonId,
    trigger_timestamp: payload.triggerTimestamp,
    time_limit: payload.durationMinutes,
    passing_score: payload.passingScore,
    max_attempts: payload.maxAttempts,
    question_ids: payload.questionIds,
  };
}

export type ExamReceipt = { id: string | null; title: string };

function readReceipt(data: { id?: unknown; title?: unknown } | null, title: string, expectedId?: string): ExamReceipt {
  const id = typeof data?.id === "string" ? data.id.trim() : "";
  return {
    id: id && (!expectedId || id === expectedId) ? id : null,
    title: typeof data?.title === "string" && data.title.trim() ? data.title : title,
  };
}

function mapBackendExamListItem(raw: BackendExamListItem): Exercise {
  return {
    id: raw.id,
    title: raw.title,
    examType: raw.exam_type,
    courseId: raw.course_id ?? "",
    courseTitle: raw.course_title ?? "",
    lessonId: raw.lesson_id ?? null,
    lessonTitle: raw.lesson_title ?? null,
    triggerTimestamp: raw.trigger_timestamp ?? null,
    questionCount: raw.total_questions ?? 0,
    durationMinutes: raw.time_limit,
    passingScore: raw.passing_score,
    maxAttempts: raw.max_attempts,
    attemptsCount: raw.attempts_count ?? 0,
    status: "ACTIVE",
  };
}

function mapBackendExamDetail(raw: BackendExamDetail): ExerciseDetail {
  const questions = [...(raw.questions ?? [])]
    .sort((a, b) => a.order - b.order)
    .map((question) => ({
      id: question.question_id,
      type: question.type,
      content: question.content,
      lessonTitle: null,
    }));

  return {
    id: raw.id,
    title: raw.title,
    examType: raw.exam_type,
    courseId: raw.course_id ?? "",
    courseTitle: "",
    lessonId: raw.lesson_id ?? null,
    lessonTitle: null,
    triggerTimestamp: raw.trigger_timestamp ?? null,
    questionCount: raw.total_questions ?? questions.length,
    durationMinutes: raw.time_limit,
    passingScore: raw.passing_score,
    maxAttempts: raw.max_attempts,
    status: "ACTIVE",
    questions,
  };
}

export const exerciseService = {
  async getExercises(params?: ExerciseListParams): Promise<PaginatedResponse<Exercise>> {
    if (isExerciseMockEnabled()) return mockGetExercises(params);
    const search = params?.search?.trim();
    const response = await apiClient.get<BackendExamListResponse>("/admin/exams", {
      params: {
        page: params?.page ?? 1,
        page_size: params?.pageSize ?? APP_CONFIG.DEFAULT_PAGE_SIZE,
        ...(params?.examType ? { exam_type: params.examType } : {}),
        ...(params?.courseId ? { course_id: params.courseId } : {}),
        ...(search ? { search } : {}),
      },
    });
    const body = response.data;
    if (!body || !Array.isArray(body.data)) {
      throw new Error(INVALID_LIST_MESSAGE);
    }
    return {
      items: body.data.map(mapBackendExamListItem),
      total: body.total,
      page: body.page,
      pageSize: body.page_size,
      totalPages: body.total_pages,
    };
  },

  async getExerciseById(id: string, signal?: AbortSignal): Promise<ExerciseDetail> {
    if (isExerciseMockEnabled()) return mockGetExerciseById(id);
    const response = await apiClient.get<BackendExamDetail>(
      `/admin/exams/${encodeURIComponent(id)}`,
      { ...(signal && { signal }) }
    );
    return mapBackendExamDetail(response.data);
  },

  async createExercise(payload: ExercisePayload): Promise<ExamReceipt | undefined> {
    if (isExerciseMockEnabled()) {
      await mockCreateExercise(payload);
      return;
    }
    const { data } = await apiClient.post("/admin/exams", toBackendExamBody(payload));
    return readReceipt(data, payload.title);
  },

  async updateExercise(id: string, payload: ExercisePayload): Promise<ExamReceipt | undefined> {
    if (isExerciseMockEnabled()) {
      await mockUpdateExercise(id, payload);
      return;
    }
    const { data } = await apiClient.put(`/admin/exams/${encodeURIComponent(id)}`, toBackendExamBody(payload));
    return readReceipt(data, payload.title, id);
  },

  async deleteExercise(id: string): Promise<void> {
    if (isExerciseMockEnabled()) {
      await mockDeleteExercise(id);
      return;
    }
    await apiClient.delete<BackendExamDeleteResponse>(`/admin/exams/${encodeURIComponent(id)}`);
  },
};
