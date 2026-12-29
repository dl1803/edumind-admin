import { apiClient } from './api-client';
import { unwrapBody } from '@/lib/unwrap';
import { resolveDateRange, type DateRangePreset } from '@/lib/dateRange';
import type {
  AiAnalytics,
  BackendAiAnalytics,
  BackendLearningAnalytics,
  BackendTopAiQuestion,
  LearningAnalytics,
  TopAiQuestion,
} from '@/types/report.types';

export function toNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function toList<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

export function toDateParams(preset: DateRangePreset) {
  const { dateFrom, dateTo } = resolveDateRange(preset);
  return {
    ...(dateFrom ? { date_from: dateFrom } : {}),
    ...(dateTo ? { date_to: dateTo } : {}),
  };
}

export function mapLearningAnalytics(raw: BackendLearningAnalytics | null | undefined): LearningAnalytics {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Dữ liệu phân tích học tập không hợp lệ.');
  }
  return {
    completionRate: toList(raw.completion_rate).map((item) => ({
      courseTitle: item.course_title ?? '',
      rate: toNumber(item.rate),
    })),
    avgWatchDuration: toList(raw.avg_watch_duration).map((item) => ({
      courseTitle: item.course_title ?? '',
      minutes: toNumber(item.minutes),
    })),
    topLessons: toList(raw.top_lessons).map((item) => ({
      lessonTitle: item.lesson_title ?? '',
      courseTitle: item.course_title ?? '',
      views: toNumber(item.views),
    })),
    highDropoutLessons: toList(raw.high_dropout_lessons).map((item) => ({
      lessonId: item.lesson_id ?? '',
      lessonTitle: item.lesson_title ?? '',
      courseTitle: item.course_title ?? '',
      dropoutRate: toNumber(item.dropout_rate),
      avgWatchPercent: toNumber(item.avg_watch_percent),
    })),
    dailyStudyTime: toList(raw.daily_study_time).map((item) => ({
      date: item.date ?? '',
      hours: toNumber(item.hours),
    })),
    retentionRate: typeof raw.retention_rate === 'number' && Number.isFinite(raw.retention_rate)
      ? raw.retention_rate
      : null,
  };
}

export function mapAiAnalytics(raw: BackendAiAnalytics | null | undefined): AiAnalytics {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Dữ liệu thống kê AI không hợp lệ.');
  }
  return {
    totalQuestions: toNumber(raw.total_questions),
    questionsToday: toNumber(raw.questions_today),
    avgResponseTimeSec: toNumber(raw.avg_response_time),
    satisfactionRate: toNumber(raw.satisfaction_rate),
    dailyChart: toList(raw.daily_chart).map((item) => ({
      date: typeof item?.date === 'string' ? item.date : '',
      count: toNumber(item?.count),
    })),
    byLessonChart: toList(raw.by_lesson_chart).map((item) => ({
      lessonTitle: typeof item?.lesson_title === 'string' ? item.lesson_title : '',
      count: toNumber(item?.count),
    })),
  };
}

export function mapTopAiQuestions(body: unknown): TopAiQuestion[] {
  const raw = body && typeof body === 'object' && !Array.isArray(body) && 'data' in body
    ? body.data
    : body;
  if (!Array.isArray(raw)) {
    throw new Error('Phản hồi câu hỏi AI phổ biến không đúng định dạng.');
  }
  return raw.map((item: BackendTopAiQuestion) => ({
    id: typeof item?.id === 'string' ? item.id : '',
    question: typeof item?.question === 'string' ? item.question : '',
    answer: typeof item?.answer === 'string' ? item.answer : '',
    sources: toList(item?.sources).map((source) => ({
      text: typeof source?.text === 'string' ? source.text : '',
      startTime: toNumber(source?.start_time),
      endTime: toNumber(source?.end_time),
    })),
    lessonTitle: typeof item?.lesson_title === 'string' ? item.lesson_title : '',
    askCount: toNumber(item?.ask_count),
    thumbsUp: toNumber(item?.thumbs_up),
    thumbsDown: toNumber(item?.thumbs_down),
    createdAt: typeof item?.created_at === 'string' ? item.created_at : '',
  }));
}

export const reportService = {
  async getLearningAnalytics(preset: DateRangePreset, courseId?: string): Promise<LearningAnalytics> {
    const response = await apiClient.get<unknown>('/admin/analytics/students', {
      params: {
        ...toDateParams(preset),
        ...(courseId && courseId !== 'all' ? { course_id: courseId } : {}),
      },
    });
    return mapLearningAnalytics(
      unwrapBody<BackendLearningAnalytics>(response.data, 'completion_rate')
    );
  },

  async getAiAnalytics(preset: DateRangePreset): Promise<AiAnalytics> {
    const response = await apiClient.get<unknown>('/admin/analytics/ai-questions', {
      params: toDateParams(preset),
    });
    return mapAiAnalytics(unwrapBody<BackendAiAnalytics>(response.data, 'total_questions'));
  },

  async getTopAiQuestions(): Promise<TopAiQuestion[]> {
    const response = await apiClient.get<unknown>('/admin/analytics/ai-questions/top');
    return mapTopAiQuestions(response.data);
  },
};
