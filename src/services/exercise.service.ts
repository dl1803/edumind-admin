import { PaginatedResponse } from "@/types/api.types";
import {
  BackendExamBody,
  Exercise,
  ExerciseDetail,
  ExerciseListParams,
  ExercisePayload,
} from "@/types/exercise.types";
import { apiClient } from "./api-client";
import {
  mockCreateExercise,
  mockGetExerciseById,
  mockGetExercises,
  mockUpdateExercise,
} from "./mock/exercise.mock";
import { parseQuestionApiError } from "./question.service";

const NOT_CONNECTED_MESSAGE = "Backend chưa cung cấp endpoint này (đang chờ xác nhận hợp đồng API).";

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

export const exerciseService = {
  getExercises(params?: ExerciseListParams): Promise<PaginatedResponse<Exercise>> {
    if (isExerciseMockEnabled()) return mockGetExercises(params);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },

  getExerciseById(id: string): Promise<ExerciseDetail> {
    if (isExerciseMockEnabled()) return mockGetExerciseById(id);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },

  async createExercise(payload: ExercisePayload): Promise<void> {
    if (isExerciseMockEnabled()) {
      await mockCreateExercise(payload);
      return;
    }
    await apiClient.post("/admin/exams", toBackendExamBody(payload));
  },

  async updateExercise(id: string, payload: ExercisePayload): Promise<void> {
    if (isExerciseMockEnabled()) {
      await mockUpdateExercise(id, payload);
      return;
    }
    await apiClient.put(`/admin/exams/${encodeURIComponent(id)}`, toBackendExamBody(payload));
  },
};
