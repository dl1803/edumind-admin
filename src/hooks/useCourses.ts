import { useEffect, useMemo, useRef } from "react";
import { isAxiosError } from "axios";
import type { CourseSaveSession } from "@/services/course-outline.service";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { courseService } from "@/services/course.service";
import { Course, CourseListParams, CoursePayload } from "@/types/course.types";
import { toast } from "@/hooks/useToast";

export function useCourses(params?: CourseListParams) {
  return useQuery({
    queryKey: ["courses", params],
    queryFn: () => courseService.getCourses(params),
    placeholderData: keepPreviousData,
  });
}

export function useCourseDetail(id?: string) {
  return useQuery({
    queryKey: ["course", id],
    queryFn: () => courseService.getCourseById(id!),
    enabled: Boolean(id),
  });
}

export function useCourseCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => courseService.getCategories(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCourseInstructors() {
  return useQuery({
    queryKey: ["instructors"],
    queryFn: () => courseService.getInstructors(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CoursePayload) => courseService.createCourse(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["courses-stats"] });
      toast.success("Đã tạo khóa học mới thành công!");
    },
    onError: (error: any) => {
      const beError = error.response?.data?.error;
      const details = beError?.details ? Object.values(beError.details).flat().join(", ") : "";
      const msg =
        beError?.message ||
        error.response?.data?.message ||
        error.message ||
        "Không thể tạo khóa học. Vui lòng thử lại.";
      toast.error(details ? `${msg} (${details})` : msg);
    },
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const latest = await courseService.getCourseById(id);
      if (latest.id !== id || latest.studentCount !== 0) {
        throw new Error("Chưa xác nhận được khóa học không có học viên. Chưa gửi lệnh xóa.");
      }
      return courseService.deleteCourse(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["courses-stats"] });
      toast.success("Đã xóa khóa học thành công!");
    },
    onError: (error: any) => {
      const beError = error.response?.data?.error;
      if (beError?.code === "COURSE_HAS_ENROLLMENTS" || error.response?.status === 409) {
        toast.error("Không thể xóa khóa học đã có học viên đăng ký. Vui lòng chọn Ẩn khóa học.");
        return;
      }
      const msg =
        beError?.message ||
        error.response?.data?.message ||
        error.message ||
        "Không thể xóa khóa học. Vui lòng thử lại.";
      toast.error(msg);
    },
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CoursePayload> }) =>
      courseService.updateCourse(id, payload),
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["courses-stats"] });
      if (updated?.id) {
        queryClient.invalidateQueries({ queryKey: ["course", updated.id] });
      }
      if (variables?.payload?.status === "ARCHIVED") {
        toast.info("Đã chuyển khóa học sang trạng thái Ẩn thành công!");
      } else {
        toast.success("Đã cập nhật thông tin khóa học thành công!");
      }
    },
    onError: (error: any) => {
      const beError = error.response?.data?.error;
      const details = beError?.details ? Object.values(beError.details).flat().join(", ") : "";
      if (
        beError?.code === "COURSE_NOT_READY_TO_PUBLISH" ||
        error.response?.status === 409
      ) {
        toast.error(
          "Khóa học chưa đủ điều kiện xuất bản: Cần tối thiểu 01 chương, bài giảng video hoàn tất và giảng viên phụ trách."
        );
        return;
      }
      const msg =
        beError?.message ||
        error.response?.data?.message ||
        error.message ||
        "Không thể cập nhật khóa học. Vui lòng thử lại.";
      toast.error(details ? `${msg} (${details})` : msg);
    },
  });
}

function saveErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const problem = error.response?.data?.error;
    if (problem?.code === "COURSE_NOT_READY_TO_PUBLISH") {
      return "Chưa thể xuất bản. Kiểm tra chương, bài giảng, video và giảng viên phụ trách.";
    }
    if (error.response?.status === 409) {
      return problem?.message || "Dữ liệu đã thay đổi. Hãy đối chiếu với bản mới trước khi lưu lại.";
    }
    if (error.response?.status === 413) return "Ảnh bìa quá lớn. Hãy chọn tệp nhỏ hơn.";
    if (problem?.message) return problem.message;
  }
  return error instanceof Error ? error.message : "Không thể lưu khóa học. Vui lòng thử lại.";
}

export function useSaveCourse(courseId?: string, initialCourse?: Course) {
  const queryClient = useQueryClient();
  const session = useMemo<CourseSaveSession>(() => ({
    courseId, ids: new Map(),
  }), [courseId]);
  const saving = useRef(false);

  useEffect(() => {
    if (!session.baseline && initialCourse && initialCourse.id === session.courseId) {
      session.baseline = initialCourse;
    }
  }, [initialCourse, session]);

  const mutation = useMutation({
    mutationFn: (payload: CoursePayload) => {
      if (payload.chapters) {
        return courseId
          ? courseService.updateCourse(courseId, payload, session)
          : courseService.createCourse(payload, session);
      }
      return courseId
        ? courseService.updateCourse(courseId, payload)
        : courseService.createCourse(payload);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["courses-stats"] });
      queryClient.invalidateQueries({ queryKey: ["course", saved.id] });
      toast.success(courseId ? "Đã cập nhật thông tin khóa học thành công!" : "Đã tạo khóa học mới thành công!");
    },
  });

  return {
    isPending: mutation.isPending,
    error: mutation.isError ? saveErrorMessage(mutation.error) : undefined,
    savedDraftId: !courseId && mutation.isError ? session.baseline?.id : undefined,
    save: async (values: CoursePayload) => {
      if (saving.current) throw new Error("Đang lưu khóa học.");
      saving.current = true;
      try {
        return await mutation.mutateAsync(values);
      } finally {
        saving.current = false;
      }
    },
  };
}
