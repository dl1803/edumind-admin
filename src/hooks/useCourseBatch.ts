import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { courseService } from "@/services/course.service";
import type { Course } from "@/types/course.types";
import { toast } from "@/hooks/useToast";

type Operation = "hide" | "publish" | "delete";
type Target = Pick<Course,
  "id" | "title" | "lessonCount" | "studentCount" | "status" | "hasPublicationStatus"
>;
type Notice = { course: Target; message: string };
type Issue = Notice & { uncertain: boolean };

export interface CourseAction {
  action: Operation;
  targets: Target[];
  skipped: Notice[];
  issues: Issue[];
  offerHide: boolean;
  rechecked?: boolean;
}

const desiredStatus = { hide: "ARCHIVED", publish: "PUBLISHED" } as const;
const verbs = { hide: "ẩn", publish: "xuất bản", delete: "xóa" };

function skipReason(course: Target, action: Operation) {
  if (action === "delete") {
    if (course.studentCount == null) return "Chưa xác định được số học viên đăng ký.";
    if (course.studentCount > 0) return `Đã có ${course.studentCount.toLocaleString("vi-VN")} học viên đăng ký.`;
    return;
  }
  if (course.hasPublicationStatus === false) return "Chưa xác định được trạng thái khóa học.";
  if (course.status === desiredStatus[action]) {
    return action === "hide" ? "Khóa học đã ẩn." : "Khóa học đã xuất bản.";
  }
  if (action === "hide" && course.status !== "PUBLISHED") return "Bản nháp chưa hiển thị công khai.";
}

function plan(action: Operation, courses: Target[]): CourseAction {
  const targets: Target[] = [];
  const skipped: Notice[] = [];
  for (const course of courses) {
    const message = skipReason(course, action);
    if (message) skipped.push({ course, message });
    else targets.push(course);
  }
  const offerHide = action === "delete" && courses.length === 1 &&
    (courses[0].studentCount ?? 0) > 0 && !skipReason(courses[0], "hide");
  return { action, targets, skipped, issues: [], offerHide };
}

function rejectionMessage(error: unknown) {
  const response = isAxiosError(error) ? error.response : undefined;
  const problem = response?.data?.error;
  if (response?.status === 403) return "Bạn không có quyền thực hiện thao tác này.";
  if (problem?.code === "COURSE_HAS_ENROLLMENTS") {
    return "Đã có học viên đăng ký. Bạn có thể ẩn khóa học để ngừng nhận học viên mới.";
  }
  if (typeof problem?.message === "string" && problem.message.trim()) return problem.message.trim();
  if (problem?.code === "COURSE_NOT_READY_TO_PUBLISH") {
    return "Hãy kiểm tra chương, bài giảng, tiến trình video và giảng viên phụ trách.";
  }
  return "Máy chủ từ chối thao tác. Hãy kiểm tra lại khóa học.";
}

// A read can confirm the desired publication state. Losing access alone cannot prove deletion.
async function reconcile(course: Target, action: Operation): Promise<Issue | null> {
  let message = "Chưa đọc được trạng thái mới nhất của khóa học.";
  try {
    const current = await courseService.getCourseById(course.id);
    if (current.id === course.id) {
      if (action === "delete") message = "Khóa học vẫn xuất hiện khi kiểm tra lại.";
      else if (current.hasPublicationStatus !== false && current.status === desiredStatus[action]) return null;
      else message = "Chưa ghi nhận thay đổi trạng thái trên máy chủ.";
    }
  } catch (error) {
    if (action === "delete" && isAxiosError(error) && error.response?.status === 404) {
      message = "Không tìm thấy khóa học. Chưa thể xác nhận lệnh xóa đã hoàn tất.";
    }
  }
  return { course, message, uncertain: true };
}

async function applyOne(course: Target, action: Operation): Promise<Issue | null> {
  const { id } = course;
  if (action === "delete") {
    try {
      const latest = await courseService.getCourseById(id);
      const message = latest.id !== id ? "Không xác minh được mã khóa học." : skipReason(latest, action);
      if (message) return { course, message: `${message} Chưa gửi lệnh xóa.`, uncertain: false };
    } catch {
      return { course, message: "Không đọc được số học viên. Chưa gửi lệnh xóa.", uncertain: false };
    }
  }
  try {
    if (action === "delete") await courseService.deleteCourse(id);
    else await courseService.updateCourse(id, { status: desiredStatus[action] });
    return null;
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (!status || status >= 500 || status === 408) return reconcile(course, action);
    return { course, message: rejectionMessage(error), uncertain: false };
  }
}

async function execute({ action, targets, issues }: CourseAction) {
  const checking = issues.length > 0;
  const pending = checking ? issues.filter(i => i.uncertain).map(i => i.course) : targets;
  const failures = issues.filter(i => !i.uncertain);
  for (let i = 0; i < pending.length; i += 4) {
    const results = await Promise.all(pending.slice(i, i + 4).map(course =>
      checking ? reconcile(course, action) : applyOne(course, action)
    ));
    for (const result of results) if (result) failures.push(result);
  }
  return failures;
}

export function useCourseBatch() {
  const client = useQueryClient();
  const locked = useRef(false);
  const [selected, setSelected] = useState(new Map<string, Target>());
  const [dialog, setDialog] = useState<CourseAction | null>(null);
  const batch = useMutation({
    retry: false,
    mutationFn: execute,
    onSuccess: async (issues, request) => {
      const { targets, action } = request;
      const ids = new Set(targets.map(item => item.id));
      await Promise.all([
        client.invalidateQueries({ queryKey: ["courses"] }),
        client.invalidateQueries({ queryKey: ["courses-stats"] }),
        client.invalidateQueries({ predicate: q => q.queryKey[0] === "course" && ids.has(String(q.queryKey[1])) }),
      ]);
      setSelected(previous => {
        const next = new Map(previous);
        for (const id of ids) next.delete(id);
        for (const { course, uncertain } of issues) {
          if (!uncertain && previous.has(course.id)) next.set(course.id, course);
        }
        return next;
      });
      if (issues.length) setDialog({ ...request, issues, rechecked: request.issues.length > 0 });
      else {
        setDialog(null);
        toast.success(`Đã ${verbs[action]} thành công ${targets.length} khóa học.`);
      }
    },
    onError: () => toast.error("Không thể xác minh kết quả. Hãy kiểm tra lại danh sách."),
    onSettled: () => { locked.current = false; },
  });

  function toggle(rows: Course[], remove: boolean) {
    if (locked.current) return;
    setSelected(previous => {
      const next = new Map(previous);
      for (const { id, title, lessonCount, studentCount, status, hasPublicationStatus } of rows) {
        if (remove) next.delete(id);
        else next.set(id, { id, title, lessonCount, studentCount, status, hasPublicationStatus });
      }
      return next;
    });
  }

  function open(action: Operation, current: Course[]) {
    if (locked.current || !selected.size) return;
    const visible = new Map(current.map(item => [item.id, item]));
    setDialog(plan(action, Array.from(selected.values(), item => visible.get(item.id) ?? item)));
  }

  function confirm() {
    if (!dialog || locked.current) return;
    const { targets, skipped, issues } = dialog;
    if (!targets.length) {
      if (dialog.offerHide) {
        setDialog(plan("hide", [skipped[0].course]));
      }
      return;
    }
    if (issues.length && !issues.some(i => i.uncertain)) return;
    locked.current = true;
    batch.mutate(dialog);
  }

  return {
    selected, toggle, open, dialog, confirm, pending: batch.isPending,
    openDelete: (course: Course) => { if (!locked.current) setDialog(plan("delete", [course])); },
    close: () => { if (!locked.current) setDialog(null); },
    clear: () => { if (!locked.current) setSelected(new Map()); },
  };
}
