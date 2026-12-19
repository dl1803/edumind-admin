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
    <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
      <SelectDropdown
        title="Khóa học"
        value={courseId}
        options={[{ label: "Chọn khóa để lọc bài", value: "" }, ...courseOptions]}
        onChange={(value) => onChange({ courseId: value, lessonId: "" })}
        placeholder="Chọn khóa để lọc bài"
        disabled={isLoadingCourses}
        fullWidth
        className="h-10 !rounded-lg !border-neutral-300 !bg-white !text-sm"
        dropdownClassName="overflow-x-hidden [&_[role=option]>span]:whitespace-normal [&_[role=option]>span]:break-words"
      />
      <SelectDropdown
        title="Bài giảng"
        value={lessonId}
        options={[{ label: "Tất cả bài giảng", value: "" }, ...lessonOptions]}
        onChange={(value) => onChange({ courseId, lessonId: value })}
        placeholder="Tất cả bài giảng"
        disabled={!courseId || isLoadingLessons}
        fullWidth
        className="h-10 !rounded-lg !border-neutral-300 !bg-white !text-sm"
        dropdownClassName="!left-auto right-0 overflow-x-hidden [&_[role=option]>span]:whitespace-normal [&_[role=option]>span]:break-words"
      />
    </div>
  );
}
