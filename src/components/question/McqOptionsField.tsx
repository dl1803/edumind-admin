"use client";

import React from "react";
import { Check } from "@phosphor-icons/react";
import { UseFormRegister } from "react-hook-form";
import { cn } from "@/lib/utils";
import type { QuestionFormValues } from "@/lib/validations/question.schema";
import { OPTION_KEYS, OptionKey } from "@/types/question.types";

interface McqOptionsFieldProps {
  mode: "single" | "multiple";
  register: UseFormRegister<QuestionFormValues>;
  correctKeys: string[];
  onSelectCorrect: (key: OptionKey) => void;
  optionMessages: (string | undefined)[];
  correctMessage?: string;
}

export function McqOptionsField({
  mode,
  register,
  correctKeys,
  onSelectCorrect,
  optionMessages,
  correctMessage,
}: McqOptionsFieldProps) {
  const inputType = mode === "single" ? "radio" : "checkbox";

  return (
    <div className="space-y-3 border-t border-neutral-200 pt-6">
      <div className="space-y-1">
        <label className="block text-base font-semibold text-neutral-900">
          Phương án trả lời <span className="text-error-600">*</span>
        </label>
        <span
          className={cn(
            "text-xs font-medium",
            correctKeys.length > 0 ? "text-info-600" : "text-neutral-600"
          )}
        >
          {mode === "single"
            ? "Chọn một phương án làm đáp án đúng"
            : `Chọn ít nhất 2 đáp án đúng (đã chọn ${correctKeys.length})`}
        </span>
      </div>

      <div className="space-y-3">
        {OPTION_KEYS.map((key, index) => {
          const isCorrect = correctKeys.includes(key);
          const errorMessage = optionMessages[index];

          return (
            <div key={key}>
              <div className="flex items-center gap-2 sm:gap-3">
                <input
                  key={`${key}-${inputType}`}
                  type={inputType}
                  name="correct-answer"
                  checked={isCorrect}
                  onChange={() => onSelectCorrect(key)}
                  aria-label={`Đáp án đúng: phương án ${key}`}
                  className={cn(
                    "size-5 shrink-0 cursor-pointer",
                    mode === "multiple" && "rounded",
                    isCorrect ? "accent-emerald-600" : "accent-purple-600"
                  )}
                />
                <div
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-md text-sm font-medium",
                    isCorrect
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-neutral-100 text-neutral-700"
                  )}
                >
                  {key}
                </div>
                <input
                  type="text"
                  aria-label={`Nội dung phương án ${key}`}
                  aria-invalid={Boolean(errorMessage)}
                  placeholder={`Nhập nội dung phương án ${key}...`}
                  className={cn(
                    "aria-[invalid=true]:border-error-600 h-10 min-w-0 flex-1 rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300",
                    isCorrect
                      ? "border-green-600 bg-green-50 text-green-950 placeholder:text-green-700"
                      : "border-neutral-300 text-neutral-900 placeholder:text-neutral-500"
                  )}
                  {...register(`options.${index}.content`)}
                />
                {isCorrect && (
                  <span className="hidden shrink-0 items-center md:inline-flex gap-1 rounded-md border border-emerald-200 bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-800">
                    <Check size={12} weight="bold" />
                    <span>Đáp án đúng</span>
                  </span>
                )}
              </div>
              {errorMessage && (
                <p role="alert" className="mt-1 pl-1 text-xs text-error-600">
                  {errorMessage}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {correctMessage && (
        <p role="alert" className="text-xs font-medium text-error-600">
          {correctMessage}
        </p>
      )}
    </div>
  );
}
