export interface BackendCourseRate {
  course_title?: string | null;
  rate?: number | null;
}

export interface BackendCourseMinutes {
  course_title?: string | null;
  minutes?: number | null;
}

export interface BackendTopLesson {
  lesson_title?: string | null;
  course_title?: string | null;
  views?: number | null;
}

export interface BackendDropoutLesson {
  lesson_id?: string | null;
  lesson_title?: string | null;
  course_title?: string | null;
  dropout_rate?: number | null;
  avg_watch_percent?: number | null;
}

export interface BackendDailyStudy {
  date?: string | null;
  hours?: number | null;
}

export interface BackendLearningAnalytics {
  completion_rate?: BackendCourseRate[] | null;
  avg_watch_duration?: BackendCourseMinutes[] | null;
  top_lessons?: BackendTopLesson[] | null;
  high_dropout_lessons?: BackendDropoutLesson[] | null;
  daily_study_time?: BackendDailyStudy[] | null;
  retention_rate?: number | null;
}

export interface LearningAnalytics {
  completionRate: { courseTitle: string; rate: number }[];
  avgWatchDuration: { courseTitle: string; minutes: number }[];
  topLessons: { lessonTitle: string; courseTitle: string; views: number }[];
  highDropoutLessons: {
    lessonId: string;
    lessonTitle: string;
    courseTitle: string;
    dropoutRate: number;
    avgWatchPercent: number;
  }[];
  dailyStudyTime: { date: string; hours: number }[];
  retentionRate: number | null;
}
