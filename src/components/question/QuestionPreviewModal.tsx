"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { QuestionFormValues } from "@/lib/validations/question.schema";
import { QuestionTypeBadge } from "./QuestionBadges";
import { OPTION_KEYS } from "@/types/question.types";

interface QuestionPreviewModalProps {
  open: boolean;
  values: QuestionFormValues | null;
  onClose: () => void;
}

function PreviewBody({ values }: { values: QuestionFormValues }) {
  const isMultiple = values.type === "multiple_choice";
  const isChoice = values.type === "single_choice" || isMultiple;
  const content = values.content.trim();

  return (
    <div className="space-y-4 [overflow-wrap:anywhere]">
      <QuestionTypeBadge type={values.type} />
      <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed text-neutral-900">
        {content === "" ? "(Chưa nhập nội dung câu hỏi)" : content}
      </p>

      {isChoice && (
        <div className="space-y-2">
          {isMultiple && <p className="text-xs text-neutral-500">Chọn tất cả các đáp án đúng</p>}
          {OPTION_KEYS.map((key, index) => {
            const optionContent = values.options[index]?.content.trim() ?? "";
            return (
              <label
                key={key}
                className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3 text-sm text-neutral-800"
              >
                <input
                  type={isMultiple ? "checkbox" : "radio"}
                  disabled
                  aria-label={`Phương án ${key}`}
                  className={cn("size-5 shrink-0", isMultiple && "rounded")}
                />
                <span className="font-bold text-neutral-500">{key}.</span>
                <span>{optionContent === "" ? "(Chưa nhập)" : optionContent}</span>
              </label>
            );
          })}
        </div>
      )}

      {values.type === "true_false" && (
        <div className="grid grid-cols-2 gap-2.5">
          {["Đúng", "Sai"].map((label) => (
            <label
              key={label}
              className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3 text-sm text-neutral-800"
            >
              <input type="radio" disabled aria-label={label} className="size-5 shrink-0" />
              <span>{label}</span>
            </label>
          ))}
        </div>
      )}

      {values.type === "essay" && (
        <textarea
          disabled
          rows={5}
          aria-label="Khung bài làm của học viên"
          placeholder="Học viên nhập bài làm tại đây..."
          className="block w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-800 placeholder:text-neutral-400"
        />
      )}
    </div>
  );
}

export function QuestionPreviewModal({ open, values, onClose }: QuestionPreviewModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Xem trước câu hỏi"
      size="lg"
      footer={
        <Button autoFocus size="sm" onClick={onClose} className="min-h-10 rounded-lg bg-primary-700 bg-none px-4 text-sm font-medium">
          Đóng xem trước
        </Button>
      }
    >
      {values && <PreviewBody values={values} />}
    </Modal>
  );
}
