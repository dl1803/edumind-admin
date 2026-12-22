import { APP_CONFIG } from "@/lib/constants";
import { PaginatedResponse } from "@/types/api.types";
import {
  EXAM_TYPES,
  ExamType,
  Exercise,
  ExerciseDetail,
  ExerciseListParams,
  ExercisePayload,
  getAllowedQuestionTypes,
} from "@/types/exercise.types";
import { DEFAULT_SAMPLE_CHAPTERS, MOCK_COURSES } from "./course.mock";
import { findMockQuestionSummaries, listMockQuestionIds } from "./question.mock";

interface MockExerciseRecord extends Exercise {
  questionIds: string[];
}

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

function createMockApiError(status: number, code: string, message: string) {
  const error = new Error(message) as Error & {
    response: { status: number; data: { error: { code: string; message: string } } };
  };
  error.response = { status, data: { error: { code, message } } };
  return error;
}

function pickQuestionIds(examType: ExamType, index: number, count: number): string[] {
  const pool = listMockQuestionIds(getAllowedQuestionTypes(examType));
  return Array.from({ length: count }, (_, offset) => pool[(index * 3 + offset) % pool.length]);
}

function buildMockExercise(index: number): MockExerciseRecord {
  const number = index + 1;
  const examType = EXAM_TYPES[index % EXAM_TYPES.length];
  const course = MOCK_COURSES[index % MOCK_COURSES.length];
  const lesson = examType === "end_course_exam" ? null : MOCK_LESSONS[index % MOCK_LESSONS.length];
  const questionIds = pickQuestionIds(
    examType,
    index,
    examType === "in_video_quiz" ? 2 + (index % 3) : 5 + (index % 4) * 5
  );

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
    questionCount: questionIds.length,
    durationMinutes: DURATIONS[index % DURATIONS.length],
    passingScore: PASSING_SCORES[index % PASSING_SCORES.length],
    maxAttempts: MAX_ATTEMPTS[index % MAX_ATTEMPTS.length],
    status: index % 6 === 5 ? "DRAFT" : "ACTIVE",
    questionIds,
  };
}

let mockExercisesDb: MockExerciseRecord[] = Array.from({ length: 18 }, (_, index) =>
  buildMockExercise(index)
);

function toExercise(record: MockExerciseRecord): Exercise {
  const { questionIds, ...exercise } = record;
  return exercise;
}

function payloadToFields(payload: ExercisePayload) {
  const course = MOCK_COURSES.find((item) => item.id === payload.courseId);
  const lesson = MOCK_LESSONS.find((item) => item.id === payload.lessonId);

  return {
    title: payload.title,
    examType: payload.examType,
    courseId: payload.courseId ?? "",
    courseTitle: course ? course.title : "",
    lessonId: payload.lessonId,
    lessonTitle: lesson ? lesson.title : null,
    triggerTimestamp: payload.triggerTimestamp,
    questionCount: payload.questionIds.length,
    durationMinutes: payload.durationMinutes,
    passingScore: payload.passingScore,
    maxAttempts: payload.maxAttempts,
    questionIds: payload.questionIds,
  };
}

function findMockExerciseIndex(id: string): number {
  const index = mockExercisesDb.findIndex((item) => item.id === id);
  if (index === -1) {
    throw createMockApiError(404, "NOT_FOUND", "Bài tập không tồn tại.");
  }
  return index;
}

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
    items: result.slice(start, start + pageSize).map(toExercise),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function mockGetExerciseById(id: string): Promise<ExerciseDetail> {
  await delay(400);
  const record = mockExercisesDb[findMockExerciseIndex(id)];
  return { ...toExercise(record), questions: findMockQuestionSummaries(record.questionIds) };
}

export async function mockCreateExercise(payload: ExercisePayload): Promise<Exercise> {
  await delay(500);

  const record: MockExerciseRecord = {
    id: `exr-${Date.now()}`,
    status: "ACTIVE",
    ...payloadToFields(payload),
  };
  mockExercisesDb = [record, ...mockExercisesDb];
  return toExercise(record);
}

export async function mockUpdateExercise(id: string, payload: ExercisePayload): Promise<Exercise> {
  await delay(500);

  const index = findMockExerciseIndex(id);
  const updated: MockExerciseRecord = { ...mockExercisesDb[index], ...payloadToFields(payload) };
  mockExercisesDb = mockExercisesDb.map((item, position) => (position === index ? updated : item));
  return toExercise(updated);
}

export async function mockDeleteExercise(id: string): Promise<void> {
  await delay(400);
  findMockExerciseIndex(id);
  mockExercisesDb = mockExercisesDb.filter((item) => item.id !== id);
}
