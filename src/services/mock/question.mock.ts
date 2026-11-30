import { APP_CONFIG } from "@/lib/constants";
import { PaginatedResponse } from "@/types/api.types";
import {
  DIFFICULTIES,
  OPTION_KEYS,
  Question,
  QUESTION_TYPES,
  QuestionListParams,
  QuestionOption,
  QuestionPayload,
  QuestionType,
} from "@/types/question.types";
import { ExerciseQuestionSummary } from "@/types/exercise.types";
import { DEFAULT_SAMPLE_CHAPTERS } from "./course.mock";

interface MockQuestionRecord extends Question {
  usedInExercisesCount: number;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_LESSONS = DEFAULT_SAMPLE_CHAPTERS.flatMap((chapter) => chapter.lessons);

const MOCK_TOPICS = [
  "kiểu dữ liệu list",
  "kiểu dữ liệu tuple",
  "từ điển dict",
  "câu lệnh if-else",
  "vòng lặp for",
  "vòng lặp while",
  "hàm và tham số",
  "biểu thức lambda",
  "xử lý ngoại lệ",
  "module và package",
];

function buildMockQuestion(index: number): MockQuestionRecord {
  const number = index + 1;
  const topic = MOCK_TOPICS[index % MOCK_TOPICS.length];
  const type = QUESTION_TYPES[index % QUESTION_TYPES.length];
  const difficulty = DIFFICULTIES[index % DIFFICULTIES.length];
  const lesson = index % 5 === 4 ? null : MOCK_LESSONS[index % MOCK_LESSONS.length];
  const isChoice = type === "single_choice" || type === "multiple_choice";

  const options: QuestionOption[] = isChoice
    ? OPTION_KEYS.map((key) => ({ key, content: `Phương án ${key} về ${topic} (câu ${number})` }))
    : [];

  let content = "";
  let correctAnswer: string | string[] | null = null;
  if (type === "single_choice") {
    content = `Phát biểu nào sau đây về ${topic} trong Python là đúng?`;
    correctAnswer = OPTION_KEYS[index % OPTION_KEYS.length];
  } else if (type === "multiple_choice") {
    content = `Những phát biểu nào sau đây về ${topic} trong Python là đúng? (Chọn nhiều phương án)`;
    correctAnswer = [OPTION_KEYS[index % 2], OPTION_KEYS[2 + (index % 2)]];
  } else if (type === "true_false") {
    content = `Khẳng định sau đúng hay sai: ${topic} luôn phải khai báo kiểu dữ liệu trước khi sử dụng.`;
    correctAnswer = index % 2 === 0 ? "TRUE" : "FALSE";
  } else {
    content = `Trình bày khái niệm ${topic} và nêu một ví dụ minh họa trong Python.`;
  }

  if (index % 7 === 0) {
    content += " Hãy giải thích chi tiết từng bước, nêu rõ trường hợp ngoại lệ và so sánh với cách tiếp cận khác trong cùng ngôn ngữ.";
  }

  return {
    id: `qst-${String(number).padStart(2, "0")}`,
    type,
    content,
    options,
    correctAnswer,
    explanation: index % 3 === 0 ? null : `Giải thích mẫu cho câu hỏi số ${number}.`,
    difficulty,
    lessonId: lesson ? lesson.id : null,
    lessonTitle: lesson ? lesson.title : null,
    courseId: lesson ? "crs-01" : null,
    gradingGuide: type === "essay" ? `Barem mẫu cho câu hỏi số ${number}.` : null,
    createdAt: new Date(Date.UTC(2026, 9, 20 + index, 8, 0, 0)).toISOString(),
    usedInExercisesCount: index % 5 === 0 ? (index % 3) + 1 : 0,
  };
}

let mockQuestionsDb: MockQuestionRecord[] = Array.from({ length: 40 }, (_, index) =>
  buildMockQuestion(index)
).reverse();

function toQuestion(record: MockQuestionRecord): Question {
  const { usedInExercisesCount, ...question } = record;
  return question;
}

function createMockApiError(status: number, code: string, message: string) {
  const error = new Error(message) as Error & {
    response: { status: number; data: { error: { code: string; message: string } } };
  };
  error.response = { status, data: { error: { code, message } } };
  return error;
}

export async function mockGetQuestions(
  params?: QuestionListParams
): Promise<PaginatedResponse<Question>> {
  await delay(400);

  const keyword = (params?.search ?? "").trim().toLowerCase();
  const result = mockQuestionsDb.filter((item) => {
    if (params?.type && item.type !== params.type) return false;
    if (params?.difficulty && item.difficulty !== params.difficulty) return false;
    if (params?.lessonId && item.lessonId !== params.lessonId) return false;
    if (keyword && !item.content.toLowerCase().includes(keyword)) return false;
    return true;
  });

  const page = params?.page || 1;
  const pageSize = params?.pageSize || APP_CONFIG.DEFAULT_PAGE_SIZE;
  const total = result.length;
  const totalPages = Math.ceil(total / pageSize) || 1;
  const start = (page - 1) * pageSize;

  return {
    items: result.slice(start, start + pageSize).map(toQuestion),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function mockDeleteQuestion(id: string): Promise<void> {
  await delay(500);

  const index = mockQuestionsDb.findIndex((item) => item.id === id);
  if (index === -1) {
    throw createMockApiError(404, "NOT_FOUND", "Câu hỏi không tồn tại.");
  }
  if (mockQuestionsDb[index].usedInExercisesCount > 0) {
    throw createMockApiError(
      409,
      "QUESTION_IN_USE",
      `Câu hỏi đang được sử dụng trong ${mockQuestionsDb[index].usedInExercisesCount} bài tập nên không thể xóa.`
    );
  }
  mockQuestionsDb = mockQuestionsDb.filter((item) => item.id !== id);
}

function resolveLessonTitle(lessonId: string | null): string | null {
  if (!lessonId) return null;
  return MOCK_LESSONS.find((lesson) => lesson.id === lessonId)?.title ?? null;
}

function findMockQuestionIndex(id: string): number {
  const index = mockQuestionsDb.findIndex((item) => item.id === id);
  if (index === -1) {
    throw createMockApiError(404, "NOT_FOUND", "Câu hỏi không tồn tại.");
  }
  return index;
}

export async function mockGetQuestionById(id: string): Promise<Question> {
  await delay(400);
  return toQuestion(mockQuestionsDb[findMockQuestionIndex(id)]);
}

export async function mockCreateQuestion(payload: QuestionPayload): Promise<Question> {
  await delay(500);

  const record: MockQuestionRecord = {
    ...payload,
    id: `qst-${Date.now()}`,
    lessonTitle: resolveLessonTitle(payload.lessonId),
    createdAt: new Date().toISOString(),
    usedInExercisesCount: 0,
  };
  mockQuestionsDb = [record, ...mockQuestionsDb];
  return toQuestion(record);
}

export async function mockUpdateQuestion(id: string, payload: QuestionPayload): Promise<Question> {
  await delay(500);

  const index = findMockQuestionIndex(id);
  const updated: MockQuestionRecord = {
    ...mockQuestionsDb[index],
    ...payload,
    lessonTitle: resolveLessonTitle(payload.lessonId),
  };
  mockQuestionsDb = mockQuestionsDb.map((item, position) => (position === index ? updated : item));
  return toQuestion(updated);
}

export function listMockQuestionIds(allowedTypes: readonly QuestionType[] = QUESTION_TYPES): string[] {
  return mockQuestionsDb
    .filter((item) => allowedTypes.includes(item.type))
    .map((item) => item.id)
    .sort();
}

export function findMockQuestionSummaries(ids: string[]): ExerciseQuestionSummary[] {
  return ids.flatMap((id) => {
    const record = mockQuestionsDb.find((item) => item.id === id);
    if (!record) return [];
    return [
      {
        id: record.id,
        type: record.type,
        content: record.content,
        difficulty: record.difficulty,
        lessonTitle: record.lessonTitle,
      },
    ];
  });
}
