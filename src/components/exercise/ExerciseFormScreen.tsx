"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CaretRight, FloppyDisk } from "@phosphor-icons/react";
import { ExerciseForm } from "@/components/exercise/ExerciseForm";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TopBarContent } from "@/context/TopBarContext";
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

  return (
    <div className="mx-auto max-w-[800px]">
      <TopBarContent
        breadcrumb={
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleCancel}
              className="cursor-pointer font-medium text-neutral-500 transition hover:text-purple-700"
            >
              Bài tập & Kiểm tra
            </button>
            <CaretRight size={10} className="text-neutral-400" />
            <h1 className="text-sm font-bold text-neutral-900">
              {isEdit ? "Chỉnh sửa bài tập" : "Tạo bài tập mới"}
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
              type="submit"
              form={FORM_ID}
              disabled={isPending}
              className="grad-nebula shadow-nebula inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FloppyDisk size={14} weight="bold" />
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
