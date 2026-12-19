import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseQuestionApiError, questionService } from "@/services/question.service";
import type { PaginatedResponse } from "@/types/api.types";
import { Question, QuestionListParams, QuestionPayload } from "@/types/question.types";
import { toast } from "@/hooks/useToast";

export function useQuestions(params: QuestionListParams) {
  return useQuery({
    queryKey: ["questions", params],
    queryFn: () => questionService.getQuestions(params),
    placeholderData: keepPreviousData,
  });
}

export function useDeleteQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => questionService.deleteQuestion(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: ["question", id], exact: true });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      toast.success("Đã xóa câu hỏi thành công!");
    },
    onError: (error) => {
      const info = parseQuestionApiError(error);
      if (info.code === "QUESTION_IN_USE") return;
      toast.error(info.message || "Không thể xóa câu hỏi. Vui lòng thử lại.");
    },
  });
}

export function useQuestionDetail(id?: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: ["question", id],
    queryFn: ({ signal }) => {
      const pages = client.getQueryCache().findAll({ queryKey: ["questions"] });
      for (const page of pages.sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)) {
        if (page.isStaleByTime(30_000) || page.state.status !== "success") continue;
        const cached = (page.state.data as PaginatedResponse<Question>).items?.find(item => item.id === id);
        if (cached) return cached;
      }
      return questionService.getQuestionById(id!, signal);
    },
    enabled: Boolean(id),
  });
}

export function useSaveQuestion(questionId?: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: QuestionPayload) =>
      questionId
        ? questionService.updateQuestion(questionId, payload)
        : questionService.createQuestion(payload),
    onSuccess: (savedQuestion) => {
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      if (questionId) {
        queryClient.setQueryData(["question", questionId], savedQuestion);
        queryClient.invalidateQueries({ queryKey: ["question", questionId] });
      }
      toast.success(questionId ? "Đã cập nhật câu hỏi thành công!" : "Đã tạo câu hỏi thành công!");
    },
    onError: (error) => {
      const info = parseQuestionApiError(error);
      toast.error(info.message || "Không thể lưu câu hỏi. Vui lòng thử lại.");
    },
  });

  return { save: mutation.mutateAsync, isPending: mutation.isPending };
}
