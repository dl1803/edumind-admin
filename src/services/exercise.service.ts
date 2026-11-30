import { PaginatedResponse } from "@/types/api.types";
import {
  Exercise,
  ExerciseDetail,
  ExerciseListParams,
  ExercisePayload,
} from "@/types/exercise.types";
import {
  mockCreateExercise,
  mockGetExerciseById,
  mockGetExercises,
  mockUpdateExercise,
} from "./mock/exercise.mock";

const NOT_CONNECTED_MESSAGE = "Chưa nối API bộ đề thật.";

export function isExerciseMockEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_USE_MOCK_EXERCISE !== undefined) {
    return process.env.NEXT_PUBLIC_USE_MOCK_EXERCISE === "true";
  }
  return process.env.NEXT_PUBLIC_USE_MOCK === "true";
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

  createExercise(payload: ExercisePayload): Promise<Exercise> {
    if (isExerciseMockEnabled()) return mockCreateExercise(payload);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },

  updateExercise(id: string, payload: ExercisePayload): Promise<Exercise> {
    if (isExerciseMockEnabled()) return mockUpdateExercise(id, payload);
    return Promise.reject(new Error(NOT_CONNECTED_MESSAGE));
  },
};
