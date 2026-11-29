import { APP_CONFIG } from "@/lib/constants";
import { PaginatedResponse } from "@/types/api.types";
import { EXAM_TYPES, ExamType, Exercise, ExerciseListParams } from "@/types/exercise.types";
import { DEFAULT_SAMPLE_CHAPTERS, MOCK_COURSES } from "./course.mock";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_LESSONS = DEFAULT_SAMPLE_CHAPTERS.flatMap((chapter) => chapter.lessons);

const TITLE_PREFIXES: Record<ExamType, string> = {
  in_video_quiz: "Quiz giữa video",
  end_lesson_exam: "Bài tập củng cố",
  end_course_exam: "Kiểm tra cuối khóa",
};

const DURATIONS = [0, 10, 15, 30];
const PASSING_SCORES = [60, 70, 75, 80, 100];
const TRIGGER_TIMESTAMPS = [135, 275, 420, 560];
const MAX_ATTEMPTS = [0, 1, 3];

function buildMockExercise(index: number): Exercise {
  const number = index + 1;
  const examType = EXAM_TYPES[index % EXAM_TYPES.length];
  const course = MOCK_COURSES[index % MOCK_COURSES.length];
  const lesson = examType === "end_course_exam" ? null : MOCK_LESSONS[index % MOCK_LESSONS.length];

  return {
    id: `exr-${String(number).padStart(2, "0")}`,
    title: `${TITLE_PREFIXES[examType]} số ${number}: ${lesson ? lesson.title : course.title}`,
    examType,
    courseId: course.id,
    courseTitle: course.title,
    lessonId: lesson ? lesson.id : null,
    lessonTitle: lesson ? lesson.title : null,
    triggerTimestamp:
      examType === "in_video_quiz" ? TRIGGER_TIMESTAMPS[index % TRIGGER_TIMESTAMPS.length] : null,
    questionCount: examType === "in_video_quiz" ? 2 + (index % 3) : 5 + (index % 4) * 5,
    durationMinutes: DURATIONS[index % DURATIONS.length],
    passingScore: PASSING_SCORES[index % PASSING_SCORES.length],
    maxAttempts: MAX_ATTEMPTS[index % MAX_ATTEMPTS.length],
    status: index % 6 === 5 ? "DRAFT" : "ACTIVE",
  };
}

const mockExercisesDb: Exercise[] = Array.from({ length: 18 }, (_, index) =>
  buildMockExercise(index)
);

export async function mockGetExercises(
  params?: ExerciseListParams
): Promise<PaginatedResponse<Exercise>> {
  await delay(400);

  const keyword = (params?.search ?? "").trim().toLowerCase();
  const result = mockExercisesDb.filter((item) => {
    if (params?.examType && item.examType !== params.examType) return false;
    if (params?.courseId && item.courseId !== params.courseId) return false;
    if (params?.status && item.status !== params.status) return false;
    if (keyword && !item.title.toLowerCase().includes(keyword)) return false;
    return true;
  });

  const page = params?.page || 1;
  const pageSize = params?.pageSize || APP_CONFIG.DEFAULT_PAGE_SIZE;
  const total = result.length;
  const totalPages = Math.ceil(total / pageSize) || 1;
  const start = (page - 1) * pageSize;

  return {
    items: result.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}
