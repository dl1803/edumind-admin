import { apiClient } from "./api-client";
import {
  Instructor,
  InstructorListParams,
  InstructorDetail,
  InstructorStats,
  DeleteInstructorResponse,
  mapBackendInstructorToInstructor,
} from "@/types/instructor.types";
import { PaginatedResponse } from "@/types/api.types";
import {
  mockGetInstructors,
  mockGetInstructorStats,
  mockDeleteInstructor,
  mockUpdateInstructorStatus,
} from "./mock/instructor.mock";

function isMockEnabled(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK === "true";
}

interface BackendPaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const instructorService = {
  async getInstructor(id: string): Promise<InstructorDetail> {
    if (isMockEnabled()) {
      const { items } = await mockGetInstructors({ pageSize: 100 });
      const item = items.find(row => row.id === id);
      if (!item) throw new Error("Không tìm thấy hồ sơ giảng viên.");
      return {
        id, name: item.fullName, title: item.degree, email: item.email, phone: item.phone,
        avatar_url: item.avatarUrl, is_active: item.isActive, created_at: item.createdAt, courses: [],
      };
    }
    const response = await apiClient.get<InstructorDetail>(`/admin/instructors/${encodeURIComponent(id)}`);
    return response.data;
  },

  async saveInstructor(form: FormData, id?: string) {
    if (isMockEnabled()) throw new Error("Không thể lưu hồ sơ khi đang xem dữ liệu mẫu.");
    const config = { headers: { "Content-Type": "multipart/form-data" } };
    const response = id
      ? await apiClient.put<InstructorDetail>(`/admin/instructors/${encodeURIComponent(id)}`, form, config)
      : await apiClient.post<InstructorDetail>("/admin/instructors", form, config);
    return response.data;
  },

  async getInstructors(params?: InstructorListParams): Promise<PaginatedResponse<Instructor>> {
    if (isMockEnabled()) {
      return mockGetInstructors(params);
    }

    const queryParams: Record<string, string | number> = {
      page: params?.page || 1,
      page_size: params?.pageSize || 10,
    };

    if (params?.search) {
      queryParams.search = params.search;
    }
    if (params?.status && params.status !== "all") {
      queryParams.status = params.status;
    }

    const response = await apiClient.get<BackendPaginatedResponse<any> | PaginatedResponse<any>>(
      "/admin/instructors",
      { params: queryParams }
    );

    const resData = response.data;
    const rawItems: any[] = Array.isArray(resData)
      ? resData
      : "data" in resData && Array.isArray(resData.data)
      ? resData.data
      : "items" in resData && Array.isArray((resData as any).items)
      ? (resData as any).items
      : [];

    let items = rawItems.map(mapBackendInstructorToInstructor);

    if (params?.specialty) {
      const s = params.specialty.toLowerCase();
      items = items.filter((item) => {
        const spec = (item.specialty || "").toLowerCase();
        const deg = (item.degree || "").toLowerCase();
        const full = `${spec} ${deg}`.toLowerCase();
        if (s === "cs") return full.includes("khoa học máy tính") || full.includes("máy tính") || full.includes("computer science");
        if (s === "se") return full.includes("phần mềm") || full.includes("software");
        if (s === "ai") return full.includes("ai") || full.includes("dữ liệu") || full.includes("trí tuệ");
        if (s === "is") return full.includes("an toàn") || full.includes("an ninh") || full.includes("attt") || full.includes("bảo mật");
        if (s === "architect") return full.includes("architect");
        if (s === "lecturer") return full.includes("lecturer");
        return full.includes(s);
      });
    }

    return {
      items,
      total: ("total" in resData ? resData.total : rawItems.length) || 0,
      page: ("page" in resData ? resData.page : params?.page) || 1,
      pageSize:
        ("page_size" in resData
          ? (resData as any).page_size
          : "pageSize" in resData
          ? (resData as any).pageSize
          : params?.pageSize) || 10,
      totalPages:
        ("total_pages" in resData
          ? (resData as any).total_pages
          : "totalPages" in resData
          ? (resData as any).totalPages
          : 1) || 1,
    };
  },

  async getInstructorStats(): Promise<InstructorStats> {
    if (isMockEnabled()) {
      return mockGetInstructorStats();
    }

    const res = await this.getInstructors({ page: 1, pageSize: 100 });
    const items = res.items;

    return {
      total: res.total,
      activeCount: items.filter((i) => i.isActive).length,
      suspendedCount: items.filter((i) => !i.isActive).length,
      totalCourses: items.reduce((sum, i) => sum + i.courseCount, 0),
    };
  },

  async deleteInstructor(id: string): Promise<DeleteInstructorResponse> {
    if (isMockEnabled()) {
      const res = await mockDeleteInstructor(id);
      return {
        message: res.message,
        instructor_id: id,
        deleted: res.success,
      };
    }

    const response = await apiClient.delete<DeleteInstructorResponse>(
      `/admin/instructors/${id}`
    );
    return response.data;
  },

  async updateInstructorStatus(id: string, isActive: boolean): Promise<Instructor> {
    if (isMockEnabled()) {
      return mockUpdateInstructorStatus(id, isActive);
    }

    const form = new FormData();
    form.set("is_active", String(isActive));
    const profile = await this.saveInstructor(form, id);
    return mapBackendInstructorToInstructor({ ...profile, courses_count: profile.courses?.length });
  },
};

