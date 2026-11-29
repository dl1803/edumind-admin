import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { exerciseService } from "@/services/exercise.service";
import { ExerciseListParams } from "@/types/exercise.types";

export function useExercises(params: ExerciseListParams) {
  return useQuery({
    queryKey: ["exercises", params],
    queryFn: () => exerciseService.getExercises(params),
    placeholderData: keepPreviousData,
  });
}
