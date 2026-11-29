"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CaretRight, Eye, FloppyDisk } from "@phosphor-icons/react";
import { QuestionForm, QuestionFormHandle } from "@/components/question/QuestionForm";
import { QuestionPreviewModal } from "@/components/question/QuestionPreviewModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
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
    <div className="mx-auto max-w-[880px]">
      <TopBarContent
        breadcrumb={
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleCancel}
              className="cursor-pointer font-medium text-neutral-500 transition hover:text-purple-700"
            >
              Ngân hàng câu hỏi
            </button>
            <CaretRight size={10} className="text-neutral-400" />
            <h1 className="text-sm font-bold text-neutral-900">
              {isEdit ? "Chỉnh sửa câu hỏi" : "Tạo câu hỏi mới"}
            </h1>
          </div>
        }
        actions={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="cursor-pointer rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={handlePreview}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
            >
              <Eye size={14} weight="bold" />
              <span>Xem trước</span>
            </button>
            <button
              type="submit"
              form={FORM_ID}
              disabled={isPending}
              className="grad-nebula shadow-nebula inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FloppyDisk size={14} weight="bold" />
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
        onClose={() => setPreviewValues(null)}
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
