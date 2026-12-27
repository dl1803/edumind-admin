import { isAxiosError } from "axios";
import { checkBaseline, syncOutline, type CourseSaveSession } from "./course-outline.service";
import { coverError, publicationIssue } from "@/lib/validations/course.schema";
import { apiClient } from "./api-client";
import {
  Course,
  CourseListParams,
  CoursePayload,
  Category,
  InstructorOption,
  Chapter,
  Lesson,
} from "@/types/course.types";
import { PaginatedResponse } from "@/types/api.types";
import {
  mockGetCourses,
  mockGetCourseById,
  mockCreateCourse,
  mockDeleteCourse,
  mockUpdateCourse,
  MOCK_CATEGORIES,
  MOCK_INSTRUCTORS,
} from "./mock/course.mock";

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

const lessonStatus: Record<string, Lesson["pipelineStatus"]> = {
  completed: "COMPLETED",
  failed: "FAILED",
  processing: "PROCESSING",
  uploading: "PROCESSING",
  uploaded: "PROCESSING",
};

function readCount(value: unknown): number | undefined {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

function mapBackendCourseToCourse(item: any): Course {
  let status: Course["status"] = "DRAFT";
  const rawStatus = (item.status || "").toUpperCase();
  if (rawStatus === "PUBLISHED" || rawStatus === "DRAFT" || rawStatus === "ARCHIVED") {
    status = rawStatus as Course["status"];
  } else if (rawStatus === "HIDDEN") {
    status = "ARCHIVED";
  }

  const price = Number(item.price ?? item.price_vnd ?? item.priceVnd ?? 0);

  const rawChapters = Array.isArray(item.chapters) ? item.chapters : [];
  const mappedChapters: Chapter[] | undefined =
    rawChapters.length > 0 || Array.isArray(item.chapters)
      ? rawChapters.map((ch: any, idx: number) => ({
          id: ch.id || `chap-${idx + 1}`,
          title: ch.title || `Chương ${idx + 1}`,
          order: ch.order ?? idx + 1,
          lessons: Array.isArray(ch.lessons)
            ? ch.lessons.map((les: any, lIdx: number) => ({
                id: les.id || `les-${lIdx + 1}`,
                title: les.title || `Bài ${lIdx + 1}`,
                description: typeof les.description === "string" ? les.description : "",
                order: les.order ?? lIdx + 1,
                durationSeconds: les.duration ?? les.durationSeconds ?? undefined,
                pipelineStatus: lessonStatus[les.video_status ?? les.pipeline_status],
                videoUrl: les.hls_stream_url || les.videoUrl,
                isPreview: les.is_trial_allowed ?? les.is_preview ?? les.isPreview,
              }))
            : [],
        }))
      : undefined;

  return {
    id: item.id,
    title: item.title || "",
    description: item.description || "",
    shortDescription:
      item.short_description ||
      item.shortDescription ||
      (typeof item.description === "string"
        ? item.description.replace(/<[^>]*>/g, "").slice(0, 200)
        : undefined),
    categoryId: item.category?.id || item.category_id || item.categoryId || "",
    categoryName: item.category?.name || item.category_name || item.categoryName,
    instructorId: item.instructor?.id || item.instructor_id || item.instructorId || "",
    instructorName:
      item.instructor?.name || item.instructor_name || item.instructorName || "",
    instructorTitle: item.instructor?.title || item.instructor_title || item.instructorTitle,
    priceVnd: price,
    status,
    hasPublicationStatus: ["PUBLISHED", "DRAFT", "HIDDEN", "ARCHIVED"].includes(rawStatus),
    totalDurationSeconds: item.total_duration ?? undefined,
    studentCount: readCount(item.enrolled_count ?? item.student_count ?? item.studentCount),
    lessonCount: readCount(item.lesson_count ?? item.total_lessons ?? item.lessonCount),
    chapterCount: readCount(item.chapter_count ?? item.chapterCount ?? mappedChapters?.length),
    thumbnailUrl: item.thumbnail_url || item.thumbnailUrl,
    createdAt: item.created_at || item.createdAt || "",
    updatedAt: item.updated_at || item.updatedAt || "",
    chapters: mappedChapters,
  };
}

async function readForSave(id: string): Promise<Course> {
  const { data } = await apiClient.get(`/courses/${id}`);
  const raw = data?.data ?? data;
  if (raw?.id !== id || !Array.isArray(raw.chapters) ||
      !raw.chapters.every((chapter: Chapter) => chapter.id && Array.isArray(chapter.lessons) &&
        chapter.lessons.every(lesson => lesson.id))) {
    throw new Error("Không đọc được đầy đủ đề cương. Hãy kiểm tra lại trước khi lưu.");
  }
  const count = raw.chapters.reduce((sum: number, chapter: Chapter) => sum + chapter.lessons.length, 0);
  if (raw.total_lessons != null && raw.total_lessons !== count) {
    throw new Error("Số bài giảng không khớp với đề cương. Hãy kiểm tra lại trước khi lưu.");
  }
  const course = mapBackendCourseToCourse(raw);
  if (!course.hasPublicationStatus) throw new Error("Chưa xác định được trạng thái khóa học.");
  return course;
}

function courseFields(payload: Partial<CoursePayload>, base?: Course) {
  const body = new FormData();
  const fields = {
    title: "title", description: "description", categoryId: "category_id",
    instructorId: "instructor_id", priceVnd: "price", status: "status",
  } as const;
  for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
    const value = payload[key];
    if (value === undefined || value === base?.[key]) continue;
    body.set(fields[key], key === "status"
      ? value === "ARCHIVED" ? "hidden" : String(value).toLowerCase()
      : String(value));
  }
  if (payload.thumbnailFile) {
    const issue = coverError(payload.thumbnailFile);
    if (issue) throw new Error(issue);
    body.set("thumbnail", payload.thumbnailFile);
  }
  return body;
}

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

async function writeCourse(id: string, body: FormData) {
  const { data } = await apiClient.put(`/admin/courses/${id}`, body, multipart);
  return mapBackendCourseToCourse(data?.data ?? data);
}

async function saveOutlineForm(
  id: string,
  payload: Partial<CoursePayload>,
  session: CourseSaveSession
) {
  const base = session.baseline;
  const chapters = payload.chapters;
  if (!base || !chapters || base.id !== id) throw new Error("Thiếu bản gốc để đối chiếu đề cương.");
  const status = payload.status ?? base.status;
  if (status === "PUBLISHED") {
    const reason = publicationIssue(chapters);
    if (reason) throw new Error(reason);
    if (!(payload.instructorId ?? base.instructorId) || (payload.priceVnd ?? base.priceVnd) < 0) {
      throw new Error("Kiểm tra giảng viên và giá bán trước khi xuất bản.");
    }
  }

  let current = await readForSave(id);
  checkBaseline(base, current, session.reorderPending);
  const publishLast = status === "PUBLISHED" && current.status !== "PUBLISHED";
  const body = courseFields({
    ...payload,
    status: publishLast ? undefined : status,
    thumbnailFile: payload.thumbnailFile === session.uploaded ? undefined : payload.thumbnailFile,
  }, current);

  if (!body.keys().next().done) {
    const updated = await writeCourse(id, body);
    if (updated.id !== id || !updated.hasPublicationStatus ||
        updated.status !== (publishLast ? current.status : status)) {
      throw new Error("Máy chủ chưa xác nhận trạng thái khóa học. Hãy kiểm tra lại trước khi lưu.");
    }
    if (body.has("thumbnail")) session.uploaded = payload.thumbnailFile!;
    checkBaseline({ ...updated, chapters: current.chapters }, updated);
    current = updated;
    session.baseline = updated;
  }

  current = await syncOutline(session, current, chapters, readForSave);
  if (publishLast) {
    if (!current.instructorId || current.instructorId !== (payload.instructorId ?? base.instructorId) ||
        current.priceVnd !== (payload.priceVnd ?? base.priceVnd) || current.status !== base.status) {
      throw new Error("Thông tin xuất bản đã thay đổi. Hãy kiểm tra giảng viên, giá và trạng thái khóa học.");
    }
    const reason = publicationIssue(current.chapters!);
    if (reason) throw new Error(reason);
    const published = await writeCourse(id, courseFields({ status: "PUBLISHED" }));
    if (published.id !== id || published.status !== "PUBLISHED") {
      throw new Error("Máy chủ chưa xác nhận xuất bản khóa học.");
    }
    return published;
  }
  return current;
}

export const courseService = {
  async getCourses(params?: CourseListParams): Promise<PaginatedResponse<Course>> {
    if (isMockEnabled()) {
      return mockGetCourses(params);
    }

    const queryParams: Record<string, unknown> = {};
    if (params?.page) queryParams.page = params.page;
    if (params?.pageSize) queryParams.page_size = params.pageSize;
    if (params?.search) queryParams.search = params.search;
    if (params?.status) {
      const s = params.status.toLowerCase();
      queryParams.status = s === "archived" ? "hidden" : s;
    }
    if (params?.categoryId) queryParams.category_id = params.categoryId;

    // Ánh xạ sortBy sang 4 giá trị enum hợp lệ của Backend Staging (08 §2.3)
    if (params?.sortBy === "priceVnd" || params?.sortBy === "price") {
      queryParams.sort_by = params.sortDir === "asc" ? "price_asc" : "price_desc";
    } else if (params?.sortBy === "studentCount" || params?.sortBy === "enrolledCount") {
      queryParams.sort_by = "recommended";
    } else {
      queryParams.sort_by = "newest";
    }

    const response = await apiClient.get<BackendPaginatedResponse<any> | PaginatedResponse<any>>(
      "/courses",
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

    const items = rawItems.map(mapBackendCourseToCourse);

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

  async getCourseById(id: string): Promise<Course> {
    if (isMockEnabled()) {
      return mockGetCourseById(id);
    }
    const response = await apiClient.get<any>(`/courses/${id}`);
    const raw =
      "data" in response.data && !("id" in response.data)
        ? (response.data as any).data
        : response.data;
    return mapBackendCourseToCourse(raw);
  },

  async createCourse(payload: CoursePayload, session: CourseSaveSession = { ids: new Map() }): Promise<Course> {
    if (isMockEnabled()) return mockCreateCourse(payload);
    if (session.baseline) return saveOutlineForm(session.baseline.id, payload, session);
    if (session.creating) {
      throw new Error("Chưa xác nhận được lần tạo trước. Hãy kiểm tra danh sách khóa học để tránh tạo trùng.");
    }
    const body = courseFields({ ...payload, status: "DRAFT" });
    session.creating = true;
    let data;
    try {
      ({ data } = await apiClient.post("/admin/courses", body, multipart));
    } catch (error) {
      if (isAxiosError(error) && error.response && error.response.status < 500) session.creating = false;
      throw error;
    }
    const created = mapBackendCourseToCourse(data?.data ?? data);
    if (!created.id) throw new Error("Máy chủ chưa trả mã khóa học. Hãy kiểm tra danh sách trước khi tạo lại.");
    session.creating = false;
    session.baseline = { ...created, ...payload, id: created.id, status: "DRAFT", chapters: [] };
    session.uploaded = payload.thumbnailFile ?? undefined;
    if (!payload.chapters?.length) return created;
    return saveOutlineForm(created.id, payload, session);
  },

  async updateCourse(id: string, payload: Partial<CoursePayload>, session?: CourseSaveSession): Promise<Course> {
    if (isMockEnabled()) return mockUpdateCourse(id, payload);
    if (payload.chapters) {
      if (!session) throw new Error("Thiếu bản gốc để đối chiếu đề cương.");
      return saveOutlineForm(id, payload, session);
    }
    const saved = await writeCourse(id, courseFields(payload));
    if (saved.id !== id || (payload.status && (!saved.hasPublicationStatus || saved.status !== payload.status))) {
      throw new Error("Chưa xác minh được trạng thái khóa học sau khi cập nhật.");
    }
    return saved;
  },

  async deleteCourse(id: string): Promise<{ success: boolean }> {
    if (isMockEnabled()) {
      return mockDeleteCourse(id);
    }
    const { data } = await apiClient.delete<{ message: string; course_id: string }>(`/admin/courses/${id}`);
    if (data?.course_id !== id) throw new Error("Chưa xác minh được khóa học đã xóa.");
    return { success: true };
  },

  async getCategories(): Promise<Category[]> {
    if (isMockEnabled()) {
      return MOCK_CATEGORIES;
    }
    const response = await apiClient.get<{ data: Category[] } | Category[]>("/categories");
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return response.data.data;
  },

  async getInstructors(): Promise<InstructorOption[]> {
    if (isMockEnabled()) {
      return MOCK_INSTRUCTORS;
    }
    const response = await apiClient.get<{ data: InstructorOption[] } | InstructorOption[]>(
      "/instructors/options"
    );
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return response.data.data;
  },
};
