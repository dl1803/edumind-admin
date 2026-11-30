import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/useToast";
import { exerciseService } from "@/services/exercise.service";
import { ExerciseListParams, ExercisePayload } from "@/types/exercise.types";

export function useExercises(params: ExerciseListParams) {
  return useQuery({
    queryKey: ["exercises", params],
    queryFn: () => exerciseService.getExercises(params),
    placeholderData: keepPreviousData,
  });
}

export function useExerciseDetail(id?: string) {
  return useQuery({
    queryKey: ["exercise", id],
    queryFn: () => exerciseService.getExerciseById(id!),
    enabled: Boolean(id),
  });
}

export function useSaveExercise(exerciseId?: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: ExercisePayload) =>
      exerciseId
        ? exerciseService.updateExercise(exerciseId, payload)
        : exerciseService.createExercise(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["exercises"] });
      if (exerciseId) {
        queryClient.invalidateQueries({ queryKey: ["exercise", exerciseId] });
      }
      toast.success(exerciseId ? "Đã cập nhật bài tập thành công!" : "Đã tạo bài tập thành công!");
    },
    onError: () => {
      toast.error("Không thể lưu bài tập. Vui lòng thử lại.");
    },
  });

  return { save: mutation.mutateAsync, isPending: mutation.isPending };
}
