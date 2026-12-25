import { format, subDays } from 'date-fns';
import type { DateRangePreset } from '@/lib/dateRange';
import type { BackendLearningAnalytics } from '@/types/report.types';

const courses = [
  {
    id: 'android', title: 'Android Kotlin', completion: 68.4, minutes: 32, retention: 74.5,
    lessons: [
      { id: '2a750fec-280b-4682-a385-26ac2dc6a02e', title: 'Kotlin Coroutines và Flow', views: 1280, watched: 42.5, dropout: 57.5 },
      { id: '2428e25b-e8d2-4684-bfbe-5b79d59a276b', title: 'Jetpack Compose', views: 985, watched: 62.1, dropout: 48.2 },
    ],
  },
  {
    id: 'ai', title: 'AI và NLP', completion: 72.8, minutes: 24, retention: 79.2,
    lessons: [
      { id: '826a5828-1c51-4d54-a19e-2c79fca3ceea', title: 'Tìm kiếm với pgvector', views: 1057, watched: 61, dropout: 39 },
    ],
  },
  {
    id: 'go', title: 'Go Backend', completion: 81.6, minutes: 36, retention: 84.1,
    lessons: [
      { id: 'b56567f6-064d-477b-89a4-3620b89eb4ba', title: 'Goroutine và channel', views: 864, watched: 55.2, dropout: 50 },
    ],
  },
  {
    id: 'web', title: 'React và TS', completion: 57.2, minutes: 28, retention: 64.2,
    lessons: [
      { id: '886a0e39-3242-4577-999a-8d6612bced0a', title: 'Quản lý trạng thái với React', views: 790, watched: 46.8, dropout: 52.3 },
    ],
  },
];

export const reportCourses = [
  { value: 'all', label: 'Tất cả khóa học' },
  ...courses.map(({ id, title }) => ({ value: id, label: title })),
  { value: 'new', label: 'Khóa học mới xuất bản (Chưa có dữ liệu)' },
];

const samples = {
  '7d': { days: 7, offset: 2, viewScale: 0.25, retention: 77.8 },
  '30d': { days: 30, offset: 0, viewScale: 1, retention: 74.5 },
  all: { days: 60, offset: -2, viewScale: 2, retention: 72.1 },
};

export type ReportPeriod = Extract<DateRangePreset, keyof typeof samples>;

export function getMockLearningReport(course: string, period: ReportPeriod): BackendLearningAnalytics {
  const selected = courses.filter(({ id }) => course === 'all' || id === course);
  const { days, offset, viewScale, retention } = samples[period];
  const lessons = selected.flatMap(({ title, lessons }) =>
    lessons.map((lesson) => ({ ...lesson, course: title }))
  );
  const today = new Date();
  const hours = [18, 21, 14, 26, 24, 32, 35, 22, 27, 19, 25, 30, 33, 38];
  const dailyHours = selected.map((item) => {
    const index = courses.indexOf(item);
    return hours.map((value, day) => value + ((day + index * 3) % 7) - index * 2);
  });

  return {
    completion_rate: selected.map(({ title, completion }) => ({ course_title: title, rate: completion + offset })),
    avg_watch_duration: selected.map(({ title, minutes }) => ({ course_title: title, minutes: minutes + offset })),
    top_lessons: lessons.map((lesson) => ({
      course_title: lesson.course, lesson_title: lesson.title, views: Math.round(lesson.views * viewScale),
    })),
    high_dropout_lessons: lessons.map((lesson) => ({
      lesson_id: lesson.id, lesson_title: lesson.title, course_title: lesson.course,
      dropout_rate: lesson.dropout - offset, avg_watch_percent: lesson.watched + offset,
    })),
    daily_study_time: Array.from({ length: selected.length ? days : 0 }, (_, index) => {
      const ago = days - index - 1;
      return {
        date: format(subDays(today, ago), 'yyyy-MM-dd'),
        hours: dailyHours.reduce((sum, series) => sum + series[ago % series.length], 0),
      };
    }),
    retention_rate: course === 'all' ? retention : selected.length ? selected[0].retention + offset : null,
  };
}
