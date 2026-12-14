import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCourseDetail } from "@/hooks/useCourses";
import { courseService } from "@/services/course.service";
import { SelectOption } from "@/components/ui/SelectDropdown";

export function useLessonOptions(courseId: string) {
  const coursesQuery = useQuery({
    queryKey: ["courses", "lesson-options"],
    queryFn: async () => {
      const pageSize = 100;
      const first = await courseService.getCourses({ page: 1, pageSize });
      const remaining = await Promise.all(
        Array.from({ length: first.totalPages - 1 }, (_, index) =>
          courseService.getCourses({ page: index + 2, pageSize })
        )
      );
      return [first, ...remaining].flatMap((page) =>
        page.items.map((course) => ({ label: course.title, value: course.id }))
      );
    },
  });
  const detailQuery = useCourseDetail(courseId || undefined);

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
    courseOptions: coursesQuery.data ?? [],
    lessonOptions,
    isLoadingCourses: coursesQuery.isLoading,
    isLoadingLessons: Boolean(courseId) && detailQuery.isLoading,
    isError: coursesQuery.isError || detailQuery.isError,
  };
}

