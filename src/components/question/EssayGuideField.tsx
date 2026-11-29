"use client";

import React from "react";
import { UseFormRegister } from "react-hook-form";
import { cn } from "@/lib/utils";
import { QUESTION_GRADING_GUIDE_MAX, QuestionFormValues } from "@/lib/validations/question.schema";

interface EssayGuideFieldProps {
  register: UseFormRegister<QuestionFormValues>;
  length: number;
  message?: string;
}

export function EssayGuideField({ register, length, message }: EssayGuideFieldProps) {
  return (
    <div className="space-y-2 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="question-grading-guide" className="text-xs font-bold text-neutral-800">
          Đáp án mẫu & Barem chấm điểm <span className="text-error-600">*</span>
        </label>
        <span className="font-mono text-[11px] tabular-nums text-neutral-400">
          {length}/{QUESTION_GRADING_GUIDE_MAX} ký tự
        </span>
      </div>
      <textarea
        id="question-grading-guide"
        rows={6}
        aria-label="Đáp án mẫu và barem chấm điểm"
        aria-invalid={Boolean(message)}
        placeholder="Nhập đáp án mẫu và thang điểm chi tiết theo từng ý..."
        className={cn(
          "block w-full resize-none rounded-xl border bg-neutral-50 p-3.5 text-xs font-medium leading-relaxed text-neutral-900 placeholder:text-neutral-400 transition focus:bg-white focus:outline-none focus:ring-1",
          message
            ? "border-error-600 focus:border-error-600 focus:ring-error-600"
            : "border-neutral-200 focus:border-purple-500 focus:ring-purple-500"
        )}
        {...register("gradingGuide")}
      />
      <div className="mt-1 flex items-start justify-between gap-3">
        <div>
          {message && (
            <p role="alert" className="text-xs text-error-600">
              {message}
            </p>
          )}
        </div>
        <p className="text-right text-[11px] font-medium text-neutral-400">
          Hiển thị cho Giảng viên khi chấm bài
        </p>
      </div>
    </div>
  );
}
