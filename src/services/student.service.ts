import { apiClient } from "./api-client";
import type { PaginatedResponse } from "@/types/api.types";
import type {
  BackendStudentDetailResponse,
  BackendStudentItem,
  BackendStudentListResponse,
  Student,
  StudentListParams,
} from "@/types/student.types";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const INVALID_DETAIL_MESSAGE = "Phản hồi chi tiết học viên không đúng định dạng.";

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
    enrolledCourses:
      typeof raw.enrolled_courses_count === "number" ? raw.enrolled_courses_count : 0,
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
        ...(keyword ? { search: keyword } : {}),
        ...(params?.status ? { status: params.status } : {}),
      },
    });

    const body = response.data;
    if (!body || !Array.isArray(body.data)) {
      throw new Error("Phản hồi danh sách học viên không đúng định dạng hợp đồng.");
    }

    const items = body.data.map(mapBackendStudent);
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
  },

  async getStudentById(id: string): Promise<Student> {
    const response = await apiClient.get<BackendStudentDetailResponse | BackendStudentItem>(
      `/admin/users/${encodeURIComponent(id)}`
    );
    const body = response.data;
    const raw = body && typeof body === "object" && "data" in body ? body.data : body;
    if (!raw || typeof raw.id !== "string" || !raw.id) {
      throw new Error(INVALID_DETAIL_MESSAGE);
    }
    return mapBackendStudent(raw);
  },

  async lockStudent(id: string): Promise<void> {
    await apiClient.put(`/admin/users/${encodeURIComponent(id)}/lock`);
  },

  async unlockStudent(id: string): Promise<void> {
    await apiClient.put(`/admin/users/${encodeURIComponent(id)}/unlock`);
  },
};
