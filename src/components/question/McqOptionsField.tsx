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
    <div className="space-y-3 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-neutral-800">
          Các phương án lựa chọn <span className="text-error-600">*</span>
        </label>
        <span
          className={cn(
            "text-[11px] font-medium",
            correctKeys.length > 0 ? "text-info-600" : "text-neutral-500"
          )}
        >
          {mode === "single"
            ? "Chọn một phương án làm đáp án đúng"
            : `Tích chọn từ 2 phương án làm đáp án đúng (Đã chọn ${correctKeys.length})`}
        </span>
      </div>

      <div className="space-y-2.5">
        {OPTION_KEYS.map((key, index) => {
          const isCorrect = correctKeys.includes(key);
          const errorMessage = optionMessages[index];

          return (
            <div key={key}>
              <div
                className={cn(
                  "flex items-center gap-3 rounded-xl border-2 p-3.5 transition",
                  errorMessage
                    ? "border-error-600 bg-error-100/20"
                    : isCorrect
                    ? "border-emerald-500 bg-emerald-50/40 shadow-xs"
                    : "border-neutral-200 bg-white hover:border-purple-200"
                )}
              >
                <input
                  key={`${key}-${inputType}`}
                  type={inputType}
                  name="correct-answer"
                  checked={isCorrect}
                  onChange={() => onSelectCorrect(key)}
                  aria-label={`Đáp án đúng: phương án ${key}`}
                  className={cn(
                    "h-4 w-4 shrink-0 cursor-pointer",
                    mode === "multiple" && "rounded",
                    isCorrect ? "accent-emerald-600" : "accent-purple-600"
                  )}
                />
                <div
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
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
                    "min-w-0 flex-1 border-none bg-transparent text-xs focus:outline-none",
                    isCorrect
                      ? "font-bold text-emerald-950 placeholder:text-emerald-700/50"
                      : "font-medium text-neutral-800 placeholder:text-neutral-400"
                  )}
                  {...register(`options.${index}.content`)}
                />
                {isCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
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
