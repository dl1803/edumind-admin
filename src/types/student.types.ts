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

export interface BackendStudentDetail extends BackendStudentItem {
  completed_courses_count?: number | null;
  total_study_hours?: number | null;
  total_attempts_count?: number | null;
  total_spent_amount?: number | null;
}

export interface BackendStudentDetailResponse {
  data: BackendStudentDetail;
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

export interface StudentDetail extends Student {
  completedCoursesCount: number;
  totalStudyHours: number;
  totalAttemptsCount: number;
  totalSpentAmount: number;
}

export interface StudentListParams {
  page?: number;
  limit?: number;
  keyword?: string;
  status?: StudentStatusFilter;
}

export type StudentAttemptStatus = "in_progress" | "submitted" | "graded" | "pending_grading";

export type StudentOrderStatus = "paid" | "pending" | "failed" | "cancelled" | "expired";

export interface BackendPaginatedResponse<T> {
  data: T[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}

export interface AdminStudentEnrollmentItem {
  course_id: string;
  course_title: string;
  thumbnail_url?: string | null;
  course_status: string;
  source: string;
  progress_percent: number;
  completed_lessons: number;
  total_lessons: number;
  last_lesson_id?: string | null;
  last_lesson_title?: string | null;
  enrolled_at: string;
  last_watched_at?: string | null;
}

export interface StudentEnrollment {
  courseId: string;
  courseTitle: string;
  thumbnailUrl: string | null;
  courseStatus: string;
  source: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  lastLessonId: string | null;
  lastLessonTitle: string | null;
  enrolledAt: string;
  lastWatchedAt: string | null;
}

export interface StudentEnrollmentListParams {
  page?: number;
  limit?: number;
}

export interface AdminStudentAttemptItem {
  attempt_id: string;
  exam_id: string;
  exam_title: string;
  exam_type: string;
  course_id?: string | null;
  course_title?: string | null;
  lesson_id?: string | null;
  lesson_title?: string | null;
  attempt_number: number;
  score?: number | null;
  max_score: number;
  passing_score: number;
  is_passed?: boolean | null;
  status: string;
  started_at: string;
  submitted_at?: string | null;
}

export interface StudentAttempt {
  attemptId: string;
  examId: string;
  examTitle: string;
  examType: string;
  courseId: string | null;
  courseTitle: string | null;
  lessonId: string | null;
  lessonTitle: string | null;
  attemptNumber: number;
  score: number | null;
  maxScore: number;
  passingScore: number;
  isPassed: boolean | null;
  status: string;
  startedAt: string;
  submittedAt: string | null;
}

export interface StudentAttemptListParams {
  page?: number;
  limit?: number;
  courseId?: string;
  status?: StudentAttemptStatus;
}

export interface AdminStudentOrderItem {
  order_id: string;
  order_code: string;
  course_id: string;
  course_title: string;
  amount: number;
  status: string;
  transaction_id?: string | null;
  failure_reason?: string | null;
  paid_at?: string | null;
  expires_at: string;
  created_at: string;
}

export interface StudentOrder {
  orderId: string;
  orderCode: string;
  courseId: string;
  courseTitle: string;
  amount: number;
  status: string;
  transactionId: string | null;
  failureReason: string | null;
  paidAt: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface StudentOrderListParams {
  page?: number;
  limit?: number;
  status?: StudentOrderStatus;
}
