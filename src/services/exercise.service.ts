import { PaginatedResponse } from "@/types/api.types";
import { Exercise, ExerciseListParams } from "@/types/exercise.types";
import { mockGetExercises } from "./mock/exercise.mock";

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
};
