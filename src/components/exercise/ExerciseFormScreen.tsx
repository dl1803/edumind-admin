"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CaretRight, FloppyDisk } from "@phosphor-icons/react";
import { ExerciseForm } from "@/components/exercise/ExerciseForm";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageHeader } from "@/components/layout/PageHeader";
import { TopBarContent } from "@/context/TopBarContext";
import type { ExamReceipt } from "@/services/exercise.service";
import { useSaveExercise } from "@/hooks/useExercises";
import { formValuesToPayload } from "@/lib/exercise";
import { ExerciseFormValues } from "@/lib/validations/exercise.schema";
import { ExerciseStatus } from "@/types/exercise.types";

const FORM_ID = "exercise-form";
const LIST_PATH = "/exercises";

interface ExerciseFormScreenProps {
  exerciseId?: string;
  initialValues?: ExerciseFormValues;
  status?: ExerciseStatus;
}

export function ExerciseFormScreen({ exerciseId, initialValues, status }: ExerciseFormScreenProps) {
  const router = useRouter();
  const skipGuardRef = useRef(false);
  const [isDirty, setIsDirty] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const { save, isPending } = useSaveExercise(exerciseId);
  const [receipt, setReceipt] = useState<ExamReceipt>();
  const submitting = useRef(false);
  const isEdit = Boolean(exerciseId);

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
    router.push(LIST_PATH);
  };

  const handleSubmit = async (values: ExerciseFormValues) => {
    if (submitting.current || receipt) return;
    submitting.current = true;
    try {
      const result = await save(formValuesToPayload(values));
      if (!result) return leave();
      skipGuardRef.current = true;
      setIsDirty(false);
      setReceipt(result);
    } catch {
      submitting.current = false;
    }
  };

  const handleCancel = () => {
    if (isDirty) {
      setShowLeaveConfirm(true);
      return;
    }
    leave();
  };

  if (receipt) {
    return (
      <section role="status" className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
        <TopBarContent breadcrumb={<span>Bài tập &amp; Kiểm tra</span>} />
        <h1 className="text-lg font-semibold">{receipt.id ? "Đã lưu bài tập" : "Chưa xác nhận được mã bài tập"}</h1>
        <p className="break-words font-medium">{receipt.title}</p>
        {receipt.id && <p className="break-all text-sm">Mã bài tập <code className="rounded-md bg-primary-50 px-2 py-1 text-primary-800">{receipt.id}</code></p>}
        <p className="text-sm leading-[22px] text-neutral-600">
          {receipt.id
            ? "Hãy lưu lại mã này trước khi rời trang. Hệ thống chưa hỗ trợ tra cứu bài tập đã lưu."
            : "Máy chủ đã phản hồi nhưng chưa xác nhận mã hợp lệ. Hãy đối chiếu trước khi tạo lại để tránh trùng bài."}
        </p>
        <button type="button" className="text-sm font-medium text-primary-700" onClick={leave}>Về Bài tập &amp; Kiểm tra</button>
      </section>
    );
  }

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
              Bài tập & Kiểm tra
            </button>
            <CaretRight size={16} className="shrink-0 text-neutral-500" />
            <span className="truncate font-medium text-neutral-900" aria-current="page">
              {isEdit ? "Chỉnh sửa bài tập" : "Tạo bài tập mới"}
            </span>
          </div>
        }
      />
      <PageHeader
        title={isEdit ? "Chỉnh sửa bài tập" : "Tạo bài tập mới"}
        description="Thiết lập thông số và chọn câu hỏi từ ngân hàng."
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
              type="submit"
              form={FORM_ID}
              disabled={isPending}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-primary-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FloppyDisk size={16} weight="bold" />
              <span>{isPending ? "Đang lưu..." : "Lưu bài tập"}</span>
            </button>
          </div>
        }
      />

      <ExerciseForm
        formId={FORM_ID}
        initialValues={initialValues}
        status={status}
        onSubmit={handleSubmit}
        onDirtyChange={setIsDirty}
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
