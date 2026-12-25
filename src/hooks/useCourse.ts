import { useQuery } from "@tanstack/react-query";
import { courseService } from "@/services/course.service";
import { Course, Chapter, Lesson } from "@/types/course.types";

export type VideoPipelineStatus = NonNullable<Lesson["pipelineStatus"]>;

export interface ExtendedLesson extends Lesson {
  fileSizeMb?: number;
  videoQuality?: string;
  videoFileName?: string;
  transcriptWordCount?: number;
  vectorChunkCount?: number;
  isFreeTrial?: boolean;
  learningObjective?: string;
  quizTitle?: string;
}

export interface ExtendedChapter extends Omit<Chapter, "lessons"> {
  description?: string;
  lessons: ExtendedLesson[];
}

export interface CourseDetailExtended extends Course {
  totalDurationHours?: number;
  accumulatedRevenueVnd?: number;
  learningOutcomes?: string[];
  prerequisites?: string[];
  chapters?: ExtendedChapter[];
}

export function useCourse(id?: string) {
  return useQuery({
    queryKey: ["course", id],
    queryFn: async (): Promise<CourseDetailExtended> => {
      if (!id) {
        throw new Error("Mã định danh khóa học không hợp lệ.");
      }

      const baseCourse = await courseService.getCourseById(id);

      const chapters = baseCourse.chapters ?? [];
      const lessons = chapters.flatMap(chapter => chapter.lessons);
      const duration = baseCourse.totalDurationSeconds ?? (
        lessons.length && lessons.every(lesson => lesson.durationSeconds != null)
          ? lessons.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0)
          : undefined
      );

      return {
        ...baseCourse,
        chapters,
        chapterCount: baseCourse.chapterCount ?? chapters.length,
        lessonCount: baseCourse.lessonCount ?? lessons.length,
        totalDurationHours: duration == null ? undefined : Math.round(duration / 360) / 10,
      };
    },
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });
}
