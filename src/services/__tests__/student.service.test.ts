import { apiClient } from "../api-client";
import { studentService } from "../student.service";

jest.mock("../api-client", () => ({
  apiClient: {
    get: jest.fn(),
    put: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.Mock;

describe("studentService (A-17 ADM-13)", () => {
  beforeEach(() => {
    mockedGet.mockReset();
  });

  describe("getStudentById", () => {
    it("maps StudentDetail including all 4 summary metrics", async () => {
      mockedGet.mockResolvedValueOnce({
        data: {
          data: {
            id: "u1",
            full_name: "Nguyễn Văn A",
            email: "a@example.com",
            avatar_url: null,
            role: "student",
            is_verified: true,
            is_locked: false,
            enrolled_courses_count: 3,
            created_at: "2026-12-17T00:00:00Z",
            completed_courses_count: 2,
            total_study_hours: 14.5,
            total_attempts_count: 7,
            total_spent_amount: 499000,
          },
        },
      });

      const result = await studentService.getStudentById("u1");

      expect(mockedGet).toHaveBeenCalledWith("/admin/users/u1");
      expect(result).toEqual({
        id: "u1",
        fullName: "Nguyễn Văn A",
        email: "a@example.com",
        emailVerified: true,
        avatarUrl: null,
        role: "student",
        status: "ACTIVE",
        enrolledCourses: 3,
        createdAt: "2026-12-17T00:00:00Z",
        completedCoursesCount: 2,
        totalStudyHours: 14.5,
        totalAttemptsCount: 7,
        totalSpentAmount: 499000,
      });
    });

    it("falls back to 0 when summary metrics are missing or null", async () => {
      mockedGet.mockResolvedValueOnce({
        data: {
          data: {
            id: "u2",
            full_name: "Học viên mới",
            email: "new@example.com",
            role: "student",
            is_verified: false,
            is_locked: false,
            completed_courses_count: null,
          },
        },
      });

      const result = await studentService.getStudentById("u2");

      expect(result.completedCoursesCount).toBe(0);
      expect(result.totalStudyHours).toBe(0);
      expect(result.totalAttemptsCount).toBe(0);
      expect(result.totalSpentAmount).toBe(0);
    });

    it("throws when response misses valid id", async () => {
      mockedGet.mockResolvedValueOnce({ data: { data: {} } });

      await expect(studentService.getStudentById("u3")).rejects.toThrow(
        "Phản hồi chi tiết học viên không đúng định dạng."
      );
    });
  });

  describe("getStudentEnrollments", () => {
    it("passes pagination params and maps nullable fields", async () => {
      mockedGet.mockResolvedValueOnce({
        data: {
          data: [
            {
              course_id: "c1",
              course_title: "Python Mastery",
              thumbnail_url: null,
              course_status: "published",
              source: "paid",
              progress_percent: 45,
              completed_lessons: 4,
              total_lessons: 9,
              last_lesson_id: null,
              last_lesson_title: null,
              enrolled_at: "2026-12-10T08:00:00Z",
              last_watched_at: null,
            },
          ],
          total: 12,
          page: 2,
          page_size: 5,
          total_pages: 3,
        },
      });

      const result = await studentService.getStudentEnrollments("u1", { page: 2, limit: 5 });

      expect(mockedGet).toHaveBeenCalledWith("/admin/users/u1/enrollments", {
        params: { page: 2, page_size: 5 },
      });
      expect(result).toEqual({
        items: [
          {
            courseId: "c1",
            courseTitle: "Python Mastery",
            thumbnailUrl: null,
            courseStatus: "published",
            source: "paid",
            progressPercent: 45,
            completedLessons: 4,
            totalLessons: 9,
            lastLessonId: null,
            lastLessonTitle: null,
            enrolledAt: "2026-12-10T08:00:00Z",
            lastWatchedAt: null,
          },
        ],
        total: 12,
        page: 2,
        pageSize: 5,
        totalPages: 3,
      });
    });

    it("throws on malformed enrollments payload", async () => {
      mockedGet.mockResolvedValueOnce({ data: { data: null } });

      await expect(studentService.getStudentEnrollments("u1")).rejects.toThrow(
        /khóa học đã đăng ký/
      );
    });
  });

  describe("getStudentAttempts", () => {
    it("passes page, page_size, course_id, status and maps attempts", async () => {
      mockedGet.mockResolvedValueOnce({
        data: {
          data: [
            {
              attempt_id: "att1",
              exam_id: "ex1",
              exam_title: "Kiểm tra giữa kỳ",
              exam_type: "quiz",
              course_id: "c1",
              course_title: "Python Mastery",
              lesson_id: null,
              lesson_title: null,
              attempt_number: 1,
              score: null,
              max_score: 100,
              passing_score: 70,
              is_passed: null,
              status: "pending_grading",
              started_at: "2026-12-16T09:00:00Z",
              submitted_at: "2026-12-16T09:30:00Z",
            },
          ],
          total: 1,
          page: 1,
          page_size: 10,
          total_pages: 1,
        },
      });

      const result = await studentService.getStudentAttempts("u1", {
        page: 1,
        limit: 10,
        courseId: "c1",
        status: "pending_grading",
      });

      expect(mockedGet).toHaveBeenCalledWith("/admin/users/u1/attempts", {
        params: {
          page: 1,
          page_size: 10,
          course_id: "c1",
          status: "pending_grading",
        },
      });
      expect(result.items[0]).toMatchObject({
        attemptId: "att1",
        examTitle: "Kiểm tra giữa kỳ",
        score: null,
        isPassed: null,
        status: "pending_grading",
      });
    });

    it("throws on malformed attempts payload", async () => {
      mockedGet.mockResolvedValueOnce({ data: {} });

      await expect(studentService.getStudentAttempts("u1")).rejects.toThrow(/lịch sử làm bài/);
    });
  });

  describe("getStudentOrders", () => {
    it("passes page, page_size, status and maps orders", async () => {
      mockedGet.mockResolvedValueOnce({
        data: {
          data: [
            {
              order_id: "ord1",
              order_code: "179748369749780",
              course_id: "c1",
              course_title: "Python Mastery",
              amount: 250000,
              status: "paid",
              transaction_id: "FT12345",
              failure_reason: null,
              paid_at: "2026-12-17T05:05:00Z",
              expires_at: "2026-12-17T05:15:00Z",
              created_at: "2026-12-17T05:00:00Z",
            },
          ],
          total: 1,
          page: 1,
          page_size: 10,
          total_pages: 1,
        },
      });

      const result = await studentService.getStudentOrders("u1", {
        page: 1,
        limit: 10,
        status: "paid",
      });

      expect(mockedGet).toHaveBeenCalledWith("/admin/users/u1/orders", {
        params: {
          page: 1,
          page_size: 10,
          status: "paid",
        },
      });
      expect(result.items[0]).toMatchObject({
        orderId: "ord1",
        orderCode: "179748369749780",
        amount: 250000,
        status: "paid",
        transactionId: "FT12345",
      });
    });

    it("throws on malformed orders payload", async () => {
      mockedGet.mockResolvedValueOnce({ data: null });

      await expect(studentService.getStudentOrders("u1")).rejects.toThrow(/lịch sử mua hàng/);
    });
  });

  describe("getStudents", () => {
    it("luôn truyền role=student lên /admin/users", async () => {
      const prevMock = process.env.NEXT_PUBLIC_USE_MOCK;
      process.env.NEXT_PUBLIC_USE_MOCK = "false";
      mockedGet.mockResolvedValueOnce({
        data: { data: [], total: 0, page: 1, page_size: 10, total_pages: 1 },
      });
      try {
        await studentService.getStudents({ page: 1, limit: 10, keyword: "an" });
        expect(mockedGet).toHaveBeenCalledWith("/admin/users", {
          params: {
            page: 1,
            page_size: 10,
            role: "student",
            search: "an",
          },
        });
      } finally {
        process.env.NEXT_PUBLIC_USE_MOCK = prevMock;
      }
    });
  });
});
