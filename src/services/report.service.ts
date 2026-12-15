import { apiClient } from './api-client';
import { unwrapBody } from '@/lib/unwrap';
import { resolveDateRange, type DateRangePreset } from '@/lib/dateRange';
import type { BackendLearningAnalytics, LearningAnalytics } from '@/types/report.types';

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
    throw new Error('Phản hồi phân tích học tập không đúng định dạng hợp đồng.');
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

export const reportService = {
  async getLearningAnalytics(preset: DateRangePreset): Promise<LearningAnalytics> {
    const response = await apiClient.get<unknown>('/admin/analytics/students', {
      params: toDateParams(preset),
    });
    return mapLearningAnalytics(
      unwrapBody<BackendLearningAnalytics>(response.data, 'completion_rate')
    );
  },
};
