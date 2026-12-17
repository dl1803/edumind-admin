import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { studentService } from "@/services/student.service";
import { toast } from "@/hooks/useToast";
import type {
  StudentAttemptListParams,
  StudentEnrollmentListParams,
  StudentListParams,
  StudentOrderListParams,
} from "@/types/student.types";

export function useStudents(params: StudentListParams) {
  return useQuery({
    queryKey: ["students", params],
    queryFn: () => studentService.getStudents(params),
    placeholderData: keepPreviousData,
  });
}

export function useStudent(id?: string) {
  return useQuery({
    queryKey: ["students", "detail", id],
    queryFn: () => studentService.getStudentById(id as string),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useStudentEnrollments(
  id?: string,
  params?: StudentEnrollmentListParams
) {
  return useQuery({
    queryKey: ["students", "detail", id, "enrollments", params],
    queryFn: () => studentService.getStudentEnrollments(id as string, params),
    placeholderData: keepPreviousData,
    enabled: Boolean(id),
  });
}

export function useStudentAttempts(
  id?: string,
  params?: StudentAttemptListParams
) {
  return useQuery({
    queryKey: ["students", "detail", id, "attempts", params],
    queryFn: () => studentService.getStudentAttempts(id as string, params),
    placeholderData: keepPreviousData,
    enabled: Boolean(id),
  });
}

export function useStudentOrders(
  id?: string,
  params?: StudentOrderListParams
) {
  return useQuery({
    queryKey: ["students", "detail", id, "orders", params],
    queryFn: () => studentService.getStudentOrders(id as string, params),
    placeholderData: keepPreviousData,
    enabled: Boolean(id),
  });
}

function resolveLockErrorMessage(error: unknown, locked: boolean): string {
  if (axios.isAxiosError(error)) {
    const code = error.response?.data?.error?.code;
    if (code === "CANNOT_LOCK_ADMIN_SELF") {
      return "Không thể khóa tài khoản quản trị viên.";
    }
    if (error.response?.status === 403) {
      return "Bạn không có quyền thực hiện thao tác này.";
    }
    if (error.response?.status === 404) {
      return "Không tìm thấy tài khoản học viên.";
    }
    const message = error.response?.data?.error?.message;
    if (typeof message === "string" && message) {
      return message;
    }
  }
  return locked
    ? "Không thể khóa tài khoản. Vui lòng thử lại."
    : "Không thể mở khóa tài khoản. Vui lòng thử lại.";
}

export function useUpdateStudentLock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, locked }: { id: string; locked: boolean }) =>
      locked ? studentService.lockStudent(id) : studentService.unlockStudent(id),
    onSuccess: (_, variables) => {
      toast.success(
        variables.locked ? "Đã khóa tài khoản học viên." : "Đã mở khóa tài khoản học viên."
      );
    },
    onError: (error, variables) => {
      toast.error(resolveLockErrorMessage(error, variables.locked));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
  });
}
