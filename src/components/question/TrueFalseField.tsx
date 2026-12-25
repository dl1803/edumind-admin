"use client";

import React from "react";
import { Check } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const TRUE_FALSE_OPTIONS = [
  { key: "TRUE", label: "Đúng" },
  { key: "FALSE", label: "Sai" },
] as const;

interface TrueFalseFieldProps {
  correctKeys: string[];
  onSelectCorrect: (key: "TRUE" | "FALSE") => void;
  correctMessage?: string;
}

export function TrueFalseField({ correctKeys, onSelectCorrect, correctMessage }: TrueFalseFieldProps) {
  return (
    <div className="space-y-3 border-t border-neutral-200 pt-6">
      <div className="space-y-1">
        <span id="true-false-answer-label" className="block text-base font-semibold text-neutral-900">
          Đáp án đúng <span className="text-error-600">*</span>
        </span>
        <span
          className={cn(
            "text-xs font-medium",
            correctKeys.length > 0 ? "text-info-600" : "text-neutral-600"
          )}
        >
          Chọn Đúng hoặc Sai làm đáp án chuẩn
        </span>
      </div>

      <div role="radiogroup" aria-labelledby="true-false-answer-label" className="grid grid-cols-2 gap-3">
        {TRUE_FALSE_OPTIONS.map(({ key, label }) => {
          const isCorrect = correctKeys.includes(key);

          return (
            <label
              key={key}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border p-3 transition focus-within:ring-2 focus-within:ring-primary-300",
                isCorrect
                  ? "border-emerald-500 bg-emerald-50/40 shadow-xs"
                  : "border-neutral-200 bg-white hover:border-purple-200"
              )}
            >
              <input
                type="radio"
                name="true-false-answer"
                checked={isCorrect}
                onChange={() => onSelectCorrect(key)}
                aria-label={`Đáp án đúng: ${label}`}
                className={cn(
                  "size-5 shrink-0 cursor-pointer",
                  isCorrect ? "accent-emerald-600" : "accent-purple-600"
                )}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 text-sm",
                  isCorrect ? "font-bold text-emerald-950" : "font-medium text-neutral-800"
                )}
              >
                {label}
              </span>
              {isCorrect && (
                <span className="hidden shrink-0 items-center sm:inline-flex gap-1 rounded-md border border-emerald-200 bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-800">
                  <Check size={12} weight="bold" />
                  <span>Đáp án đúng</span>
                </span>
              )}
            </label>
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
