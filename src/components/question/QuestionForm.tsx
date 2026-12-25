"use client";

import React, { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { CheckCircle, CheckSquare, Info, PencilSimple, RadioButton } from "@phosphor-icons/react";
import { Controller, DefaultValues, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { McqOptionsField } from "@/components/question/McqOptionsField";
import { TrueFalseField } from "@/components/question/TrueFalseField";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { useLessonOptions } from "@/hooks/useLessonOptions";
import { cn } from "@/lib/utils";
import {
  QUESTION_CONTENT_MAX,
  QUESTION_EXPLANATION_MAX,
  QuestionFormValues,
  questionFormSchema,
} from "@/lib/validations/question.schema";
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  OPTION_KEYS,
  OptionKey,
  QUESTION_TYPE_LABELS,
  QUESTION_TYPES,
  QuestionType,
  createEmptyOptions,
} from "@/types/question.types";

const TYPE_ICONS: Record<QuestionType, React.ReactNode> = {
  single_choice: <RadioButton size={16} weight="bold" />,
  multiple_choice: <CheckSquare size={16} weight="bold" />,
  true_false: <CheckCircle size={16} weight="bold" />,
  essay: <PencilSimple size={16} weight="bold" />,
};

const CONTENT_LABELS: Record<QuestionType, string> = {
  single_choice: "Nội dung câu hỏi",
  multiple_choice: "Nội dung câu hỏi",
  true_false: "Mệnh đề khẳng định",
  essay: "Nội dung câu hỏi lý thuyết",
};

const CONTENT_PLACEHOLDERS: Record<QuestionType, string> = {
  single_choice: "Nhập nội dung câu hỏi trắc nghiệm đơn lựa chọn tại đây...",
  multiple_choice: "Nhập nội dung câu hỏi trắc nghiệm đa lựa chọn tại đây...",
  true_false: "Nhập mệnh đề khẳng định để học viên chọn Đúng hoặc Sai...",
  essay: "Nhập nội dung câu hỏi tự luận tại đây...",
};

const EXPLANATION_LABELS: Record<QuestionType, string> = {
  single_choice: "Giải thích chi tiết cho đáp án đúng",
  multiple_choice: "Giải thích chi tiết cho các đáp án đúng",
  true_false: "Giải thích chi tiết cho đáp án đúng",
  essay: "Giải thích chi tiết & Gợi ý cho học viên",
};

const DEFAULT_VALUES: DefaultValues<QuestionFormValues> = {
  type: "single_choice",
  content: "",
  options: createEmptyOptions(),
  correctKeys: [],
  explanation: "",
  difficulty: "medium",
  lessonId: "",
  courseId: "",
};

export interface QuestionFormHandle {
  getValues: () => QuestionFormValues;
}

interface QuestionFormProps {
  formId?: string;
  initialValues?: QuestionFormValues;
  onSubmit: (values: QuestionFormValues) => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

export const QuestionForm = forwardRef<QuestionFormHandle, QuestionFormProps>(function QuestionForm(
  { formId = "question-create-form", initialValues, onSubmit, onDirtyChange },
  ref
) {
  const [pendingType, setPendingType] = useState<QuestionType | null>(null);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    getValues,
    clearErrors,
    reset,
    formState: { errors, isSubmitted, isDirty },
  } = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    defaultValues: initialValues ?? DEFAULT_VALUES,
  });

  const type = watch("type");
  const content = watch("content");
  const explanation = watch("explanation");
  const correctKeys = watch("correctKeys");
  const courseId = watch("courseId");

  useImperativeHandle(ref, () => ({ getValues }), [getValues]);

  useEffect(() => {
    if (initialValues && !isDirty) {
      reset(initialValues);
    }
  }, [initialValues, isDirty, reset]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const { courseOptions, lessonOptions, isLoadingCourses, isLoadingLessons, ensureCoursesLoaded } =
    useLessonOptions(courseId, { lazyCourses: Boolean(initialValues?.courseId) });

  const hasAnswerData = () => {
    const values = getValues();
    return (
      values.options.some((option) => option.content.trim() !== "") ||
      values.correctKeys.length > 0
    );
  };

  const applyType = (next: QuestionType) => {
    setValue("type", next, { shouldDirty: true });
    setValue("options", createEmptyOptions());
    setValue("correctKeys", []);
    clearErrors(["options", "correctKeys"]);
  };

  const requestTypeChange = (next: QuestionType) => {
    if (next === type) return;
    if (hasAnswerData()) {
      setPendingType(next);
      return;
    }
    applyType(next);
  };

  const handleSelectCorrect = (key: OptionKey) => {
    const current = getValues("correctKeys");
    const next =
      type === "multiple_choice"
        ? OPTION_KEYS.filter((optionKey) =>
            optionKey === key ? !current.includes(key) : current.includes(optionKey)
          )
        : [key];
    setValue("correctKeys", next, { shouldDirty: true, shouldValidate: isSubmitted });
  };

  const handleSelectTrueFalse = (key: "TRUE" | "FALSE") => {
    setValue("correctKeys", [key], { shouldDirty: true, shouldValidate: isSubmitted });
  };

  const optionMessages = OPTION_KEYS.map((_, index) => errors.options?.[index]?.content?.message);
  const hasExplanation = (explanation ?? "").trim().length > 0;

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,30%)]">
      <div className="min-w-0 space-y-6 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
        <div className="space-y-3 border-b border-neutral-200 pb-6">
          <h2 className="text-base font-semibold text-neutral-900">
            Loại câu hỏi <span className="text-error-600">*</span>
          </h2>

          <div
            role="radiogroup"
            aria-label="Loại câu hỏi"
            className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 sm:grid-cols-4"
          >
            {QUESTION_TYPES.map((value) => {
              const isSelected = type === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => requestTypeChange(value)}
                  className={cn(
                    "flex min-h-10 cursor-pointer items-center justify-center gap-1 rounded-lg border px-1 text-sm transition [&>svg]:shrink-0",
                    isSelected
                      ? "border-primary-300 bg-white font-semibold text-primary-700 shadow-sm"
                      : "border-transparent font-medium text-neutral-700 hover:bg-white hover:text-primary-700"
                  )}
                >
                  {TYPE_ICONS[value]}
                  <span>{QUESTION_TYPE_LABELS[value]}</span>
                </button>
              );
            })}
          </div>
          {errors.type && (
            <p role="alert" className="text-xs text-error-600">
              {errors.type.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="question-content" className="text-base font-semibold text-neutral-900">
              {CONTENT_LABELS[type]} <span className="text-error-600">*</span>
            </label>
            <span className="font-mono text-xs tabular-nums text-neutral-600">
              {(content ?? "").length}/{QUESTION_CONTENT_MAX} ký tự
            </span>
          </div>
          <textarea
            id="question-content"
            rows={3}
            aria-label={CONTENT_LABELS[type]}
            aria-invalid={Boolean(errors.content)}
            placeholder={CONTENT_PLACEHOLDERS[type]}
            className={cn(
              "block w-full resize-y rounded-lg border p-3 text-sm leading-[22px] text-neutral-900 placeholder:text-neutral-500 transition focus:bg-white focus:outline-none focus:ring-1",
              errors.content
                ? "border-error-600 focus:border-error-600 focus:ring-error-600"
                : "border-neutral-300 focus:border-primary-600 focus:ring-purple-500"
            )}
            {...register("content")}
          />
          {errors.content && (
            <p role="alert" className="text-xs text-error-600">
              {errors.content.message}
            </p>
          )}
        </div>

        {(type === "single_choice" || type === "multiple_choice") && (
          <McqOptionsField
            mode={type === "multiple_choice" ? "multiple" : "single"}
            register={register}
            correctKeys={correctKeys}
            onSelectCorrect={handleSelectCorrect}
            optionMessages={optionMessages}
            correctMessage={errors.correctKeys?.message}
          />
        )}

        {type === "true_false" && (
          <TrueFalseField
            correctKeys={correctKeys}
            onSelectCorrect={handleSelectTrueFalse}
            correctMessage={errors.correctKeys?.message}
          />
        )}

        <div className="space-y-2 border-t border-neutral-200 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="question-explanation"
              className="flex items-center gap-1.5 text-base font-semibold text-neutral-900"
            >
              <Info
                size={15}
                weight="fill"
                className={hasExplanation ? "text-blue-600" : "text-neutral-500"}
              />
              <span>{EXPLANATION_LABELS[type]}</span>
            </label>
            <span className="font-mono text-xs tabular-nums text-neutral-600">
              {(explanation ?? "").length}/{QUESTION_EXPLANATION_MAX} ký tự
            </span>
          </div>
          <div>
            <textarea
              id="question-explanation"
              rows={3}
              aria-label="Giải thích chi tiết"
              aria-invalid={Boolean(errors.explanation)}
              placeholder="Nhập lời giải thích hoặc gợi ý cho học viên (tùy chọn)"
              className={cn(
                "block w-full resize-y rounded-lg border p-3 text-sm leading-[22px] placeholder:text-neutral-500 transition focus:bg-white focus:outline-none focus:ring-1",
                errors.explanation
                  ? "border-error-600 bg-neutral-50 text-neutral-900 focus:border-error-600 focus:ring-error-600"
                  : hasExplanation
                  ? "border-blue-200 bg-blue-50/50 text-blue-950 focus:border-blue-500 focus:ring-blue-500"
                  : "border-neutral-300 text-neutral-800 focus:border-purple-500 focus:ring-purple-500"
              )}
              {...register("explanation")}
            />
            <div className="mt-1 flex items-start justify-between gap-3">
              <div>
                {errors.explanation && (
                  <p role="alert" className="text-xs text-error-600">
                    {errors.explanation.message}
                  </p>
                )}
              </div>
              <p className="text-right text-xs font-medium text-neutral-600">
                Hiển thị cho học viên sau khi hoàn thành bài tập
              </p>
            </div>
          </div>
        </div>

      </div>

      <aside className="min-w-0 space-y-4">
        <div className="space-y-5 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
          <h2 className="text-base font-semibold text-neutral-900">Thông tin chung</h2>
          <div className="min-w-0 space-y-2">
            <span id="question-difficulty-label" className="block text-sm font-medium text-neutral-800">
              Độ khó câu hỏi <span className="text-error-600">*</span>
            </span>
            <Controller
              name="difficulty"
              control={control}
              render={({ field }) => (
                <div role="group" aria-labelledby="question-difficulty-label" className="grid grid-cols-[1fr_1.5fr_1fr] gap-1 rounded-lg bg-neutral-100 p-1">
                  {DIFFICULTIES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={field.value === value}
                      onClick={() => field.onChange(value)}
                      className={cn(
                        "min-h-9 rounded-md border text-sm font-medium transition",
                        field.value === value
                          ? "border-primary-300 bg-white text-primary-700"
                          : "border-transparent text-neutral-700 hover:bg-white"
                      )}
                    >
                      {DIFFICULTY_LABELS[value]}
                    </button>
                  ))}
                </div>
              )}
            />
            {errors.difficulty && (
              <p role="alert" className="text-xs text-error-600">
                {errors.difficulty.message}
              </p>
            )}
          </div>

          <div className="min-w-0 space-y-2">
            <label htmlFor="question-course-select" className="block text-sm font-medium text-neutral-800">
              Khóa học (tùy chọn)
            </label>
            <SelectDropdown
              id="question-course-select"
              name="courseId"
              title="Khóa học"
              value={courseId}
              options={[{ label: "Không gắn khóa học", value: "" }, ...courseOptions]}
              onOpen={ensureCoursesLoaded}
              onChange={(value) => {
                setValue("courseId", value, { shouldDirty: true });
                setValue("lessonId", "", { shouldDirty: true });
              }}
              placeholder="Chọn khóa học"
              className="h-10 !rounded-lg !border-neutral-300 !bg-white !text-sm"
              dropdownClassName="[&_[role=option]>span]:whitespace-normal [&_[role=option]>span]:break-words"
              fullWidth
              disabled={isLoadingCourses}
            />
          </div>

          <div className="min-w-0 space-y-2">
            <label htmlFor="question-lesson-select" className="block text-sm font-medium text-neutral-800">
              Bài giảng liên quan (tùy chọn)
            </label>
            <Controller
              name="lessonId"
              control={control}
              render={({ field }) => (
                <SelectDropdown
                  id="question-lesson-select"
                  name="lessonId"
                  title="Bài giảng liên quan"
                  value={field.value}
                  options={[{ label: "Không gắn bài giảng", value: "" }, ...lessonOptions]}
                  onChange={field.onChange}
                  placeholder="Không gắn bài giảng"
                  className="h-10 !rounded-lg !border-neutral-300 !bg-white !text-sm"
                  dropdownClassName="[&_[role=option]>span]:whitespace-normal [&_[role=option]>span]:break-words"
                  fullWidth
                  disabled={!courseId || isLoadingLessons}
                />
              )}
            />
            <p className="text-xs leading-5 text-neutral-600">Chọn khóa học để xem các bài giảng tương ứng.</p>
          </div>
        </div>
        {isDirty && (
          <p role="status" className="flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900">
            <Info size={18} className="shrink-0" />
            Bạn có thay đổi chưa lưu.
          </p>
        )}
      </aside>

      <ConfirmDialog
        open={pendingType !== null}
        title="Đổi loại câu hỏi"
        description="Các phương án hoặc đáp án đã nhập sẽ bị xóa khi đổi loại câu hỏi. Bạn có muốn tiếp tục?"
        confirmLabel="Đổi loại"
        destructive
        onConfirm={() => {
          if (pendingType) applyType(pendingType);
          setPendingType(null);
        }}
        onClose={() => setPendingType(null)}
      />
    </form>
  );
});
