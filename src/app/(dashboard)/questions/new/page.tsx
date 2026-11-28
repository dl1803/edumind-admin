"use client";

import React from "react";
import Link from "next/link";
import { CaretRight, FloppyDisk } from "@phosphor-icons/react";
import { QuestionForm } from "@/components/question/QuestionForm";
import { TopBarContent } from "@/context/TopBarContext";
import { toast } from "@/hooks/useToast";

const FORM_ID = "question-create-form";

export default function NewQuestionPage() {
  const handleSubmit = () => {
    toast.info("Dữ liệu câu hỏi hợp lệ. Chức năng lưu sẽ được hoàn thiện ở bước tiếp theo.");
  };

  return (
    <div className="mx-auto max-w-[880px]">
      <TopBarContent
        breadcrumb={
          <div className="flex items-center gap-2 text-xs">
            <Link href="/questions" className="font-medium text-neutral-500 transition hover:text-purple-700">
              Ngân hàng câu hỏi
            </Link>
            <CaretRight size={10} className="text-neutral-400" />
            <h1 className="text-sm font-bold text-neutral-900">Tạo câu hỏi mới</h1>
          </div>
        }
        actions={
          <div className="flex items-center gap-3">
            <Link
              href="/questions"
              className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
            >
              Hủy bỏ
            </Link>
            <button
              type="submit"
              form={FORM_ID}
              className="grad-nebula shadow-nebula inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white transition hover:opacity-95"
            >
              <FloppyDisk size={14} weight="bold" />
              <span>Lưu câu hỏi</span>
            </button>
          </div>
        }
      />

      <QuestionForm formId={FORM_ID} onSubmit={handleSubmit} />
    </div>
  );
}
