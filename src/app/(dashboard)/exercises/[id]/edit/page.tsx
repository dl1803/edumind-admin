"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CaretRight, WarningCircle } from "@phosphor-icons/react";
import { ExerciseFormScreen } from "@/components/exercise/ExerciseFormScreen";
import { Skeleton } from "@/components/ui/Skeleton";
import { TopBarContent } from "@/context/TopBarContext";
import { useExerciseDetail } from "@/hooks/useExercises";
import { exerciseToFormValues } from "@/lib/exercise";
import { isExerciseMockEnabled, parseExerciseApiError } from "@/services/exercise.service";

function EditBreadcrumb() {
  return (
    <div className="flex items-center gap-2 text-xs">
      <Link href="/exercises" className="font-medium text-neutral-500 transition hover:text-purple-700">
        Bài tập & Kiểm tra
      </Link>
      <CaretRight size={10} className="text-neutral-400" />
      <h1 className="text-sm font-bold text-neutral-900">Chỉnh sửa bài tập</h1>
    </div>
  );
}

export default function EditExercisePage() {
  const params = useParams();
  const exerciseId = params?.id as string;
  const { data: exercise, isLoading, isError, error } = useExerciseDetail(exerciseId);
  const initialValues = useMemo(
    () => (exercise ? exerciseToFormValues(exercise) : undefined),
    [exercise]
  );

  if (!isExerciseMockEnabled()) {
    return (
      <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
        <TopBarContent breadcrumb={<EditBreadcrumb />} />
        <h1 className="text-lg font-semibold">Chưa hỗ trợ mở bài tập để chỉnh sửa</h1>
        <p className="text-sm text-neutral-600">Hệ thống chưa hỗ trợ đọc chi tiết bài tập đã lưu. Hãy giữ lại mã bài tập để đối chiếu.</p>
        <Link className="inline-block text-sm font-medium text-primary-700" href="/exercises">Về Bài tập &amp; Kiểm tra</Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[800px] space-y-6">
        <TopBarContent breadcrumb={<EditBreadcrumb />} />
        <Skeleton className="h-[420px] w-full rounded-2xl" />
        <Skeleton className="h-[240px] w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !exercise || !initialValues) {
    return (
      <div className="mx-auto max-w-[800px]">
        <TopBarContent breadcrumb={<EditBreadcrumb />} />
        <div className="flex min-h-[calc(100vh-220px)] flex-col items-center justify-center p-6">
          <div className="w-full max-w-md space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <WarningCircle size={32} />
            </div>
            <h2 className="text-base font-bold text-neutral-800">
              {parseExerciseApiError(error).status === 404
                ? "Không tìm thấy bài tập này. Vui lòng kiểm tra lại đường dẫn."
                : "Hiện chưa thể mở bài tập này để chỉnh sửa. Vui lòng thử lại sau."}
            </h2>
            <Link
              href="/exercises"
              className="grad-nebula shadow-nebula inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-xs font-bold text-white transition hover:opacity-95"
            >
              Quay lại danh sách bài tập
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ExerciseFormScreen
      key={exercise.id}
      exerciseId={exercise.id}
      initialValues={initialValues}
      status={exercise.status}
    />
  );
}
