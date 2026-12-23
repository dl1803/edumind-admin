import { apiClient } from "./api-client";
import type { PaginatedResponse } from "@/types/api.types";
import type {
  AdminStudentAttemptItem,
  AdminStudentEnrollmentItem,
  AdminStudentOrderItem,
  BackendPaginatedResponse,
  BackendStudentDetail,
  BackendStudentDetailResponse,
  BackendStudentItem,
  BackendStudentListResponse,
  Student,
  StudentAttempt,
  StudentAttemptListParams,
  StudentDetail,
  StudentEnrollment,
  StudentEnrollmentListParams,
  StudentListParams,
  StudentOrder,
  StudentOrderListParams,
} from "@/types/student.types";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const INVALID_DETAIL_MESSAGE = "Phản hồi chi tiết học viên không đúng định dạng.";

function toFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function normalizePaginatedResponse<TRaw, TItem>(
  body: BackendPaginatedResponse<TRaw> | null | undefined,
  page: number,
  limit: number,
  invalidMessage: string,
  mapper: (raw: TRaw) => TItem
): PaginatedResponse<TItem> {
  if (!body || !Array.isArray(body.data)) {
    throw new Error(invalidMessage);
  }

  const items = body.data.map(mapper);
  const total = typeof body.total === "number" ? body.total : items.length;
  const pageSize =
    typeof body.page_size === "number" && body.page_size > 0 ? body.page_size : limit;

  return {
    items,
    total,
    page: typeof body.page === "number" ? body.page : page,
    pageSize,
    totalPages:
      typeof body.total_pages === "number"
        ? body.total_pages
        : Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function mapBackendStudent(raw: BackendStudentItem): Student {
  const emailVerified = typeof raw.is_verified === "boolean" ? raw.is_verified : null;
  const unlockedStatus = emailVerified ? "ACTIVE" : "UNLOCKED";
  return {
    id: raw.id,
    fullName: raw.full_name ?? "",
    email: raw.email ?? "",
    emailVerified,
    avatarUrl: raw.avatar_url ?? null,
    role: raw.role === "student" || raw.role === "admin" ? raw.role : null,
    status: typeof raw.is_locked === "boolean" ? (raw.is_locked ? "LOCKED" : unlockedStatus) : null,
    enrolledCourses: toFiniteNumber(raw.enrolled_courses_count),
    createdAt: raw.created_at ?? "",
  };
}

export function mapBackendStudentDetail(raw: BackendStudentDetail): StudentDetail {
  return {
    ...mapBackendStudent(raw),
    completedCoursesCount: toFiniteNumber(raw.completed_courses_count),
    totalStudyHours: toFiniteNumber(raw.total_study_hours),
    totalAttemptsCount: toFiniteNumber(raw.total_attempts_count),
    totalSpentAmount: toFiniteNumber(raw.total_spent_amount),
  };
}

export function mapBackendStudentEnrollment(
  raw: AdminStudentEnrollmentItem
): StudentEnrollment {
  return {
    courseId: raw.course_id,
    courseTitle: raw.course_title ?? "",
    thumbnailUrl: raw.thumbnail_url ?? null,
    courseStatus: raw.course_status ?? "",
    source: raw.source ?? "",
    progressPercent: toFiniteNumber(raw.progress_percent),
    completedLessons: toFiniteNumber(raw.completed_lessons),
    totalLessons: toFiniteNumber(raw.total_lessons),
    lastLessonId: raw.last_lesson_id ?? null,
    lastLessonTitle: raw.last_lesson_title ?? null,
    enrolledAt: raw.enrolled_at ?? "",
    lastWatchedAt: raw.last_watched_at ?? null,
  };
}

export function mapBackendStudentAttempt(raw: AdminStudentAttemptItem): StudentAttempt {
  return {
    attemptId: raw.attempt_id,
    examId: raw.exam_id,
    examTitle: raw.exam_title ?? "",
    examType: raw.exam_type ?? "",
    courseId: raw.course_id ?? null,
    courseTitle: raw.course_title ?? null,
    lessonId: raw.lesson_id ?? null,
    lessonTitle: raw.lesson_title ?? null,
    attemptNumber: toFiniteNumber(raw.attempt_number),
    score: typeof raw.score === "number" && Number.isFinite(raw.score) ? raw.score : null,
    maxScore: toFiniteNumber(raw.max_score),
    passingScore: toFiniteNumber(raw.passing_score),
    isPassed: typeof raw.is_passed === "boolean" ? raw.is_passed : null,
    status: raw.status ?? "",
    startedAt: raw.started_at ?? "",
    submittedAt: raw.submitted_at ?? null,
  };
}

export function mapBackendStudentOrder(raw: AdminStudentOrderItem): StudentOrder {
  return {
    orderId: raw.order_id,
    orderCode: raw.order_code ?? "",
    courseId: raw.course_id,
    courseTitle: raw.course_title ?? "",
    amount: toFiniteNumber(raw.amount),
    status: raw.status ?? "",
    transactionId: raw.transaction_id ?? null,
    failureReason: raw.failure_reason ?? null,
    paidAt: raw.paid_at ?? null,
    expiresAt: raw.expires_at ?? "",
    createdAt: raw.created_at ?? "",
  };
}

export const studentService = {
  async getStudents(params?: StudentListParams): Promise<PaginatedResponse<Student>> {
    const page = params?.page ?? DEFAULT_PAGE;
    const limit = params?.limit ?? DEFAULT_LIMIT;
    const keyword = params?.keyword?.trim();

    const response = await apiClient.get<BackendStudentListResponse>("/admin/users", {
      params: {
        page,
        page_size: limit,
        role: "student",
        ...(keyword ? { search: keyword } : {}),
        ...(params?.status ? { status: params.status } : {}),
      },
    });

    return normalizePaginatedResponse(
      response.data,
      page,
      limit,
      "Phản hồi danh sách học viên không đúng định dạng hợp đồng.",
      mapBackendStudent
    );
  },

  async getStudentById(id: string): Promise<StudentDetail> {
    const response = await apiClient.get<BackendStudentDetailResponse | BackendStudentDetail>(
      `/admin/users/${encodeURIComponent(id)}`
    );
    const body = response.data;
    const raw = body && typeof body === "object" && "data" in body ? body.data : body;
    if (!raw || typeof raw.id !== "string" || !raw.id) {
      throw new Error(INVALID_DETAIL_MESSAGE);
    }
    return mapBackendStudentDetail(raw);
  },

  async getStudentEnrollments(
    id: string,
    params?: StudentEnrollmentListParams
  ): Promise<PaginatedResponse<StudentEnrollment>> {
    const page = params?.page ?? DEFAULT_PAGE;
    const limit = params?.limit ?? DEFAULT_LIMIT;

    const response = await apiClient.get<BackendPaginatedResponse<AdminStudentEnrollmentItem>>(
      `/admin/users/${encodeURIComponent(id)}/enrollments`,
      {
        params: { page, page_size: limit },
      }
    );

    return normalizePaginatedResponse(
      response.data,
      page,
      limit,
      "Phản hồi danh sách khóa học đã đăng ký không đúng định dạng hợp đồng.",
      mapBackendStudentEnrollment
    );
  },

  async getStudentAttempts(
    id: string,
    params?: StudentAttemptListParams
  ): Promise<PaginatedResponse<StudentAttempt>> {
    const page = params?.page ?? DEFAULT_PAGE;
    const limit = params?.limit ?? DEFAULT_LIMIT;
    const courseId = params?.courseId?.trim();

    const response = await apiClient.get<BackendPaginatedResponse<AdminStudentAttemptItem>>(
      `/admin/users/${encodeURIComponent(id)}/attempts`,
      {
        params: {
          page,
          page_size: limit,
          ...(courseId ? { course_id: courseId } : {}),
          ...(params?.status ? { status: params.status } : {}),
        },
      }
    );

    return normalizePaginatedResponse(
      response.data,
      page,
      limit,
      "Phản hồi lịch sử làm bài không đúng định dạng hợp đồng.",
      mapBackendStudentAttempt
    );
  },

  async getStudentOrders(
    id: string,
    params?: StudentOrderListParams
  ): Promise<PaginatedResponse<StudentOrder>> {
    const page = params?.page ?? DEFAULT_PAGE;
    const limit = params?.limit ?? DEFAULT_LIMIT;

    const response = await apiClient.get<BackendPaginatedResponse<AdminStudentOrderItem>>(
      `/admin/users/${encodeURIComponent(id)}/orders`,
      {
        params: {
          page,
          page_size: limit,
          ...(params?.status ? { status: params.status } : {}),
        },
      }
    );

    return normalizePaginatedResponse(
      response.data,
      page,
      limit,
      "Phản hồi lịch sử mua hàng không đúng định dạng hợp đồng.",
      mapBackendStudentOrder
    );
  },

  async lockStudent(id: string): Promise<void> {
    await apiClient.put(`/admin/users/${encodeURIComponent(id)}/lock`);
  },

  async unlockStudent(id: string): Promise<void> {
    await apiClient.put(`/admin/users/${encodeURIComponent(id)}/unlock`);
  },
};
