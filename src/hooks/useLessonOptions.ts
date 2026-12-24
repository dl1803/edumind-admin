import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCourseDetail } from "@/hooks/useCourses";
import { courseService } from "@/services/course.service";
import { SelectOption } from "@/components/ui/SelectDropdown";

export const LESSON_OPTIONS_STALE_TIME_MS = 5 * 60 * 1000;
export const LESSON_OPTIONS_GC_TIME_MS = 10 * 60 * 1000;

export interface UseLessonOptionsConfig {
  lazyCourses?: boolean;
}

export function useLessonOptions(courseId: string, config?: UseLessonOptionsConfig) {
  const lazyCourses = config?.lazyCourses ?? false;
  const [coursesRequested, setCoursesRequested] = useState(!lazyCourses);

  const coursesQuery = useQuery({
    queryKey: ["courses", "lesson-options"],
    enabled: coursesRequested,
    staleTime: LESSON_OPTIONS_STALE_TIME_MS,
    gcTime: LESSON_OPTIONS_GC_TIME_MS,
    queryFn: async () => {
      const pageSize = 100;
      const first = await courseService.getCourses({ page: 1, pageSize });
      const remaining = await Promise.all(
        Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) =>
          courseService.getCourses({ page: index + 2, pageSize })
        )
      );
      return [first, ...remaining].flatMap((page) =>
        page.items.map((course) => ({ label: course.title, value: course.id }))
      );
    },
  });
  const detailQuery = useCourseDetail(courseId || undefined);

  const ensureCoursesLoaded = useCallback(() => {
    setCoursesRequested(true);
  }, []);

  const courseOptions = useMemo<SelectOption[]>(() => {
    const loaded = coursesQuery.data ?? [];
    if (loaded.length > 0) return loaded;
    if (courseId && detailQuery.data?.title) {
      return [{ label: detailQuery.data.title, value: courseId }];
    }
    return [];
  }, [coursesQuery.data, courseId, detailQuery.data]);

  const lessonOptions = useMemo<SelectOption[]>(
    () =>
      (detailQuery.data?.chapters ?? []).flatMap((chapter) =>
        chapter.lessons.map((lesson) => ({
          label: `${chapter.title} · ${lesson.title}`,
          value: lesson.id,
        }))
      ),
    [detailQuery.data]
  );

  return {
    courseOptions,
    lessonOptions,
    isLoadingCourses: coursesRequested && coursesQuery.isLoading,
    isLoadingLessons: Boolean(courseId) && detailQuery.isLoading,
    isError: coursesQuery.isError || detailQuery.isError,
    ensureCoursesLoaded,
  };
}

