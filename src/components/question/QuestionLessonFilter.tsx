"use client";

import React from "react";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { useLessonOptions } from "@/hooks/useLessonOptions";

interface QuestionLessonFilterProps {
  courseId: string;
  lessonId: string;
  onChange: (next: { courseId: string; lessonId: string }) => void;
}

export function QuestionLessonFilter({ courseId, lessonId, onChange }: QuestionLessonFilterProps) {
  const { courseOptions, lessonOptions, isLoadingCourses, isLoadingLessons } =
    useLessonOptions(courseId);

  return (
    <div className="flex items-center gap-2">
      <SelectDropdown
        value={courseId}
        options={[{ label: "Chọn khóa để lọc bài", value: "" }, ...courseOptions]}
        onChange={(value) => onChange({ courseId: value, lessonId: "" })}
        placeholder="Chọn khóa để lọc bài"
        disabled={isLoadingCourses}
        className="min-w-[205px] max-w-[280px]"
        dropdownClassName="overflow-x-hidden"
      />
      <SelectDropdown
        value={lessonId}
        options={[{ label: "Tất cả bài giảng", value: "" }, ...lessonOptions]}
        onChange={(value) => onChange({ courseId, lessonId: value })}
        placeholder="Tất cả bài giảng"
        disabled={!courseId || isLoadingLessons}
        className="min-w-[175px] max-w-[260px]"
        dropdownClassName="!left-auto right-0 overflow-x-hidden"
      />
    </div>
  );
}
