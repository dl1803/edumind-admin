export type StudentStatus = "ACTIVE" | "UNLOCKED" | "LOCKED";

export type StudentStatusFilter = "active" | "locked" | "unverified";

export type StudentRole = "student" | "admin";

export interface BackendStudentItem {
  id: string;
  full_name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
  role?: string | null;
  is_verified?: boolean | null;
  is_locked?: boolean;
  enrolled_courses_count?: number | null;
  created_at?: string | null;
}

export interface BackendStudentListResponse {
  data: BackendStudentItem[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}

export interface BackendStudentDetailResponse {
  data: BackendStudentItem;
  message?: string;
}

export interface Student {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean | null;
  avatarUrl: string | null;
  role: StudentRole | null;
  status: StudentStatus | null;
  enrolledCourses: number;
  createdAt: string;
}

export interface StudentListParams {
  page?: number;
  limit?: number;
  keyword?: string;
  status?: StudentStatusFilter;
}
