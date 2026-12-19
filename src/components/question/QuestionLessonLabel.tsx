"use client";

import { cn } from "@/lib/utils";
import { useCourseDetail } from "@/hooks/useCourses";
import type { Question } from "@/types/question.types";

interface QuestionLessonLabelProps {
  question: Partial<Pick<Question, "courseId" | "lessonId" | "lessonTitle">>;
  className?: string;
  emptyLabel?: string;
}

export function QuestionLessonLabel({
  question,
  className,
  emptyLabel = "Không gắn bài giảng",
}: QuestionLessonLabelProps) {
  const { courseId, lessonId, lessonTitle } = question;
  const title = lessonTitle?.trim();
  const { data } = useCourseDetail(!title && lessonId && courseId ? courseId : undefined);
  const lesson = data?.chapters
    ?.flatMap((chapter) => chapter.lessons)
    .find((item) => item.id === lessonId);
  const label = title || lesson?.title.trim() || (lessonId ? "Đã gắn bài giảng" : emptyLabel);

  return (
    <span className={cn("min-w-0 [overflow-wrap:anywhere]", className)} title={label}>
      {label}
    </span>
  );
}
