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

export interface BackendAiDailyPoint {
  date?: string | null;
  count?: number | null;
}

export interface BackendAiLessonCount {
  lesson_title?: string | null;
  count?: number | null;
}

export interface BackendAiAnalytics {
  total_questions?: number | null;
  questions_today?: number | null;
  avg_response_time?: number | null;
  satisfaction_rate?: number | null;
  daily_chart?: BackendAiDailyPoint[] | null;
  by_lesson_chart?: BackendAiLessonCount[] | null;
}

export interface BackendAiSource {
  chunk_id?: string | null;
  text?: string | null;
  start_time?: number | null;
  end_time?: number | null;
  relevance_score?: number | null;
}

export interface BackendTopAiQuestion {
  id?: string | null;
  question?: string | null;
  answer?: string | null;
  sources?: BackendAiSource[] | null;
  lesson_title?: string | null;
  ask_count?: number | null;
  thumbs_up?: number | null;
  thumbs_down?: number | null;
  created_at?: string | null;
}

export interface AiAnalytics {
  totalQuestions: number;
  questionsToday: number;
  avgResponseTimeSec: number;
  satisfactionRate: number;
  dailyChart: { date: string; count: number }[];
  byLessonChart: { lessonTitle: string; count: number }[];
}

export interface AiSource {
  text: string;
  startTime: number;
  endTime: number;
}

export interface TopAiQuestion {
  id: string;
  question: string;
  answer: string;
  sources: AiSource[];
  lessonTitle: string;
  askCount: number;
  thumbsUp: number;
  thumbsDown: number;
  createdAt: string;
}
