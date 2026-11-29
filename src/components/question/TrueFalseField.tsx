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
    <div className="space-y-3 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-neutral-800">
          Thiết lập đáp án chuẩn của mệnh đề <span className="text-error-600">*</span>
        </label>
        <span
          className={cn(
            "text-[11px] font-medium",
            correctKeys.length > 0 ? "text-info-600" : "text-neutral-500"
          )}
        >
          Chọn Đúng hoặc Sai làm đáp án chuẩn
        </span>
      </div>

      <div role="radiogroup" aria-label="Đáp án đúng" className="grid grid-cols-2 gap-2.5">
        {TRUE_FALSE_OPTIONS.map(({ key, label }) => {
          const isCorrect = correctKeys.includes(key);

          return (
            <label
              key={key}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 transition",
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
                  "h-4 w-4 shrink-0 cursor-pointer",
                  isCorrect ? "accent-emerald-600" : "accent-purple-600"
                )}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 text-xs",
                  isCorrect ? "font-bold text-emerald-950" : "font-medium text-neutral-800"
                )}
              >
                {label}
              </span>
              {isCorrect && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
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
