"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CaretRight, Eye, FloppyDisk } from "@phosphor-icons/react";
import { QuestionForm, QuestionFormHandle } from "@/components/question/QuestionForm";
import { QuestionPreviewModal } from "@/components/question/QuestionPreviewModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { TopBarContent } from "@/context/TopBarContext";
import { useSaveQuestion } from "@/hooks/useQuestions";
import { formValuesToPayload } from "@/lib/question";
import { QuestionFormValues } from "@/lib/validations/question.schema";

const FORM_ID = "question-form";

interface QuestionFormScreenProps {
  questionId?: string;
  initialValues?: QuestionFormValues;
}

export function QuestionFormScreen({ questionId, initialValues }: QuestionFormScreenProps) {
  const router = useRouter();
  const formRef = useRef<QuestionFormHandle>(null);
  const previewTrigger = useRef<HTMLButtonElement>(null);
  const skipGuardRef = useRef(false);
  const [isDirty, setIsDirty] = useState(false);
  const [previewValues, setPreviewValues] = useState<QuestionFormValues | null>(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const { save, isPending } = useSaveQuestion(questionId);
  const isEdit = Boolean(questionId);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      if (skipGuardRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const leave = () => {
    skipGuardRef.current = true;
    router.push("/questions");
  };

  const handleSubmit = async (values: QuestionFormValues) => {
    try {
      await save(formValuesToPayload(values));
      leave();
    } catch {
      return;
    }
  };

  const handleCancel = () => {
    if (isDirty) {
      setShowLeaveConfirm(true);
      return;
    }
    leave();
  };

  const handlePreview = () => {
    const values = formRef.current?.getValues();
    if (values) setPreviewValues(values);
  };

  return (
    <div className="space-y-6">
      <TopBarContent
        breadcrumb={
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <button
              type="button"
              onClick={handleCancel}
              className="truncate cursor-pointer font-medium text-neutral-600 transition hover:text-purple-700"
            >
              <span className="sm:hidden">Câu hỏi</span>
              <span className="hidden sm:inline">Ngân hàng câu hỏi</span>
            </button>
            <CaretRight size={16} className="shrink-0 text-neutral-500" />
            <span className="truncate font-medium text-neutral-900" aria-current="page">
              {isEdit ? "Chỉnh sửa câu hỏi" : "Tạo câu hỏi mới"}
            </span>
          </div>
        }
      />
      <PageHeader
        title={isEdit ? "Chỉnh sửa câu hỏi" : "Tạo câu hỏi mới"}
        description="Soạn nội dung, đáp án và liên kết câu hỏi với bài giảng."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="min-h-10 cursor-pointer rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              ref={previewTrigger}
              onClick={handlePreview}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              <Eye size={16} weight="bold" />
              <span>Xem trước</span>
            </button>
            <button
              type="submit"
              form={FORM_ID}
              disabled={isPending}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-primary-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FloppyDisk size={16} weight="bold" />
              <span>{isPending ? "Đang lưu..." : isEdit ? "Cập nhật câu hỏi" : "Lưu câu hỏi"}</span>
            </button>
          </div>
        }
      />

      <QuestionForm
        ref={formRef}
        formId={FORM_ID}
        initialValues={initialValues}
        onSubmit={handleSubmit}
        onDirtyChange={setIsDirty}
      />

      <QuestionPreviewModal
        open={previewValues !== null}
        values={previewValues}
        onClose={() => {
          setPreviewValues(null);
          previewTrigger.current?.focus({ preventScroll: true });
        }}
      />

      <ConfirmDialog
        open={showLeaveConfirm}
        title="Thay đổi chưa được lưu"
        description={
          isEdit
            ? "Các thay đổi bạn vừa chỉnh sửa sẽ không được lưu nếu bạn rời đi."
            : "Các thông tin bạn vừa nhập sẽ bị hủy bỏ nếu bạn rời đi."
        }
        confirmLabel="Rời đi không lưu"
        cancelLabel="Tiếp tục chỉnh sửa"
        destructive
        onConfirm={leave}
        onClose={() => setShowLeaveConfirm(false)}
      />
    </div>
  );
}
