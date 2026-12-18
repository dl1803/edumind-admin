"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { WarningCircle } from "@phosphor-icons/react";
import { QuestionPickerModal } from "@/components/exercise/QuestionPickerModal";
import { Skeleton } from "@/components/ui/Skeleton";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { StatusText } from "@/components/ui/StatusText";
import { useLessonOptions } from "@/hooks/useLessonOptions";
import { createDefaultExerciseFormValues } from "@/lib/exercise";
import { cn } from "@/lib/utils";
import { ExerciseFormValues, exerciseFormSchema } from "@/lib/validations/exercise.schema";
import {
  EXAM_TYPES,
  EXAM_TYPE_LABELS,
  EXERCISE_STATUS_LABELS,
  ExerciseQuestionSummary,
  ExerciseStatus,
  getAllowedQuestionTypes,
  isExamType,
} from "@/types/exercise.types";

const SelectedQuestionList = dynamic(
  () => import("@/components/exercise/SelectedQuestionList").then((m) => m.SelectedQuestionList),
  { ssr: false, loading: () => <Skeleton className="h-40 w-full" /> }
);

const FIELD_BASE =
  "block h-[42px] w-full rounded-xl border bg-neutral-50 px-3.5 py-2.5 text-xs font-medium text-neutral-900 transition placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-1";

function fieldClass(hasError: boolean) {
  return cn(
    FIELD_BASE,
    hasError
      ? "border-error-600 focus:border-error-600 focus:ring-error-600"
      : "border-neutral-200 focus:border-purple-500 focus:ring-purple-500"
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-center gap-1.5 text-xs text-error-600">
      <WarningCircle size={14} weight="fill" className="shrink-0 text-error-600" />
      <span>{message}</span>
    </p>
  );
}

interface ExerciseFormProps {
  formId: string;
  initialValues?: ExerciseFormValues;
  status?: ExerciseStatus;
  onSubmit: (values: ExerciseFormValues) => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

export function ExerciseForm({
  formId,
  initialValues,
  status,
  onSubmit,
  onDirtyChange,
}: ExerciseFormProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors, isSubmitted, isDirty },
  } = useForm<ExerciseFormValues>({
    resolver: zodResolver(exerciseFormSchema),
    defaultValues: initialValues ?? createDefaultExerciseFormValues(),
  });

  const examType = watch("examType");
  const courseId = watch("courseId");
  const lessonId = watch("lessonId");
  const passingScore = watch("passingScore");
  const questions = watch("questions");

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const { courseOptions, lessonOptions, isLoadingCourses, isLoadingLessons } =
    useLessonOptions(courseId);

  const allowedTypes = getAllowedQuestionTypes(examType);
  const isCourseLevel = examType === "end_course_exam";

  const handleExamTypeChange = (value: string) => {
    if (!isExamType(value)) return;
    setValue("examType", value, { shouldDirty: true });
    if (value === "end_course_exam") {
      setValue("lessonId", "", { shouldDirty: true });
    }
    if (value !== "in_video_quiz") {
      setValue("triggerTimestamp", "", { shouldDirty: true });
    }
    if (isSubmitted) void trigger();
  };

  const handleCourseChange = (value: string) => {
    setValue("courseId", value, { shouldDirty: true });
    setValue("lessonId", "", { shouldDirty: true });
    if (isSubmitted) void trigger(["courseId", "lessonId"]);
  };

  const handleQuestionsChange = (next: ExerciseQuestionSummary[]) => {
    setValue("questions", next, { shouldDirty: true, shouldValidate: isSubmitted });
  };

  const handlePickerConfirm = (picked: ExerciseQuestionSummary[]) => {
    const existingIds = new Set(questions.map((question) => question.id));
    handleQuestionsChange([
      ...questions,
      ...picked.filter((question) => !existingIds.has(question.id)),
    ]);
    setIsPickerOpen(false);
  };

  return (
    <>
      <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <div className="space-y-5 rounded-2xl border border-purple-100 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-purple-100 pb-3">
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-neutral-900">1. Thiết lập thông số bài tập</h2>
              <p className="text-xs text-neutral-500">
                Cấu hình tên bài, vị trí hiển thị và quy chế làm bài của học viên.
              </p>
            </div>
            {status && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
                Trạng thái:
                <StatusText status={status} labelOverride={EXERCISE_STATUS_LABELS[status]} />
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 items-start gap-x-6 gap-y-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="exercise-title" className="block text-xs font-bold text-neutral-800">
                Tên bài tập / Bài kiểm tra <span className="text-error-600">*</span>
              </label>
              <input
                id="exercise-title"
                type="text"
                aria-invalid={Boolean(errors.title)}
                placeholder="Ví dụ: Bài tập củng cố Cú pháp Python..."
                className={fieldClass(Boolean(errors.title))}
                {...register("title")}
              />
              <FieldError message={errors.title?.message} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="exercise-duration" className="block text-xs font-bold text-neutral-800">
                Thời gian làm bài (phút)
              </label>
              <input
                id="exercise-duration"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                aria-invalid={Boolean(errors.durationMinutes)}
                className={cn(fieldClass(Boolean(errors.durationMinutes)), "font-mono tabular-nums")}
                {...register("durationMinutes", { valueAsNumber: true })}
              />
              <p className="text-[11px] text-neutral-400">Nhập 0 để cho phép làm bài không giới hạn.</p>
              <FieldError message={errors.durationMinutes?.message} />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-800">
                Vị trí gắn bài tập <span className="text-error-600">*</span>
              </label>
              <SelectDropdown
                value={examType}
                options={EXAM_TYPES.map((value) => ({ label: EXAM_TYPE_LABELS[value], value }))}
                onChange={handleExamTypeChange}
                placeholder="Chọn vị trí gắn bài tập"
                size="lg"
                fullWidth
                error={Boolean(errors.examType)}
              />
              <FieldError message={errors.examType?.message} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="exercise-passing" className="block text-xs font-bold text-neutral-800">
                Điểm đạt tối thiểu (%) <span className="text-error-600">*</span>
              </label>
              <input
                id="exercise-passing"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                step={1}
                aria-invalid={Boolean(errors.passingScore)}
                className={cn(fieldClass(Boolean(errors.passingScore)), "font-mono tabular-nums")}
                {...register("passingScore", { valueAsNumber: true })}
              />
              <FieldError message={errors.passingScore?.message} />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-800">
                {isCourseLevel ? "Khóa học áp dụng" : "Khóa học"}
                {isCourseLevel && <span className="text-error-600"> *</span>}
              </label>
              <SelectDropdown
                value={courseId}
                options={[{ label: "Chọn khóa học", value: "" }, ...courseOptions]}
                onChange={handleCourseChange}
                placeholder="Chọn khóa học"
                size="lg"
                fullWidth
                disabled={isLoadingCourses}
                error={Boolean(errors.courseId)}
              />
              <FieldError message={errors.courseId?.message} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="exercise-attempts" className="block text-xs font-bold text-neutral-800">
                Số lần làm tối đa
              </label>
              <input
                id="exercise-attempts"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                aria-invalid={Boolean(errors.maxAttempts)}
                className={cn(fieldClass(Boolean(errors.maxAttempts)), "font-mono tabular-nums")}
                {...register("maxAttempts", { valueAsNumber: true })}
              />
              <p className="text-[11px] text-neutral-400">Nhập 0 để không giới hạn số lần làm.</p>
              <FieldError message={errors.maxAttempts?.message} />
            </div>

            {!isCourseLevel && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-800">
                  Bài giảng <span className="text-error-600">*</span>
                </label>
                <SelectDropdown
                  value={lessonId}
                  options={[{ label: "Chọn bài giảng", value: "" }, ...lessonOptions]}
                  onChange={(value) =>
                    setValue("lessonId", value, { shouldDirty: true, shouldValidate: isSubmitted })
                  }
                  placeholder="Chọn bài giảng"
                  size="lg"
                  fullWidth
                  disabled={!courseId || isLoadingLessons}
                  error={Boolean(errors.lessonId)}
                />
                <FieldError message={errors.lessonId?.message} />
              </div>
            )}

            {examType === "in_video_quiz" && (
              <div className="space-y-1.5">
                <label htmlFor="exercise-trigger" className="block text-xs font-bold text-neutral-800">
                  Mốc thời gian dừng video <span className="text-error-600">*</span>
                </label>
                <input
                  id="exercise-trigger"
                  type="text"
                  aria-invalid={Boolean(errors.triggerTimestamp)}
                  placeholder="Ví dụ: 04:35 hoặc 275s"
                  className={cn(fieldClass(Boolean(errors.triggerTimestamp)), "font-mono")}
                  {...register("triggerTimestamp")}
                />
                <FieldError message={errors.triggerTimestamp?.message} />
              </div>
            )}
          </div>
        </div>

        <SelectedQuestionList
          questions={questions}
          allowedTypes={allowedTypes}
          passingScore={passingScore}
          errorMessage={errors.questions?.message}
          onChange={handleQuestionsChange}
          onOpenPicker={() => setIsPickerOpen(true)}
        />
      </form>

      <QuestionPickerModal
        open={isPickerOpen}
        selectedIds={questions.map((question) => question.id)}
        allowedTypes={allowedTypes}
        onClose={() => setIsPickerOpen(false)}
        onConfirm={handlePickerConfirm}
      />
    </>
  );
}
