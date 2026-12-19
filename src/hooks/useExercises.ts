import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "@/hooks/useToast";
import { exerciseService, isExerciseMockEnabled, parseExerciseApiError } from "@/services/exercise.service";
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
    enabled: isExerciseMockEnabled() && Boolean(id),
  });
}

class OfflineError extends Error {}

export function useSaveExercise(exerciseId?: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    networkMode: "always",
    mutationFn: async (payload: ExercisePayload) => {
      if (navigator.onLine === false) throw new OfflineError();

      return exerciseId
        ? exerciseService.updateExercise(exerciseId, payload)
        : exerciseService.createExercise(payload);
    },
    onSuccess: (receipt) => {
      if (receipt && !receipt.id) return;
      queryClient.invalidateQueries({ queryKey: ["exercises"] });
      if (exerciseId) {
        queryClient.invalidateQueries({ queryKey: ["exercise", exerciseId] });
      }
      toast.success(exerciseId ? "Đã cập nhật bài tập thành công!" : "Đã tạo bài tập thành công!");
    },
    onError: (error) => {
      if (error instanceof OfflineError || (axios.isAxiosError(error) && error.code === "ERR_NETWORK")) {
        toast.error("Không có kết nối Internet. Vui lòng kiểm tra mạng và thử lại.");
        return;
      }

      const response = error && typeof error === "object" && "response" in error ? error.response : undefined;
      const { message } = parseExerciseApiError({ response });
      toast.error(message?.trim() || "Không thể lưu bài tập. Vui lòng thử lại.");
    },
  });

  return { save: mutation.mutateAsync, isPending: mutation.isPending };
}
