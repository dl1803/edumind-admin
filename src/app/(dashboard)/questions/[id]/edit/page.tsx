"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CaretRight, WarningCircle } from "@phosphor-icons/react";
import { QuestionFormScreen } from "@/components/question/QuestionFormScreen";
import { Skeleton } from "@/components/ui/Skeleton";
import { TopBarContent } from "@/context/TopBarContext";
import { useQuestionDetail } from "@/hooks/useQuestions";
import { questionToFormValues } from "@/lib/question";

function EditBreadcrumb() {
  return (
    <div className="flex items-center gap-2 text-xs">
      <Link href="/questions" className="font-medium text-neutral-500 transition hover:text-purple-700">
        Ngân hàng câu hỏi
      </Link>
      <CaretRight size={10} className="text-neutral-400" />
      <h1 className="text-sm font-bold text-neutral-900">Chỉnh sửa câu hỏi</h1>
    </div>
  );
}

export default function EditQuestionPage() {
  const params = useParams();
  const questionId = params?.id as string;
  const { data: question, isLoading, isError } = useQuestionDetail(questionId);
  const initialValues = useMemo(
    () => (question ? questionToFormValues(question) : undefined),
    [question]
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[880px]">
        <TopBarContent breadcrumb={<EditBreadcrumb />} />
        <Skeleton className="h-[640px] w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !question || !initialValues) {
    return (
      <div className="mx-auto max-w-[880px]">
        <TopBarContent breadcrumb={<EditBreadcrumb />} />
        <div className="flex min-h-[calc(100vh-220px)] flex-col items-center justify-center p-6">
          <div className="w-full max-w-md space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <WarningCircle size={32} />
            </div>
            <h2 className="text-base font-bold text-neutral-800">
              Không tìm thấy câu hỏi yêu cầu hoặc câu hỏi đã bị xóa.
            </h2>
            <Link
              href="/questions"
              className="grad-nebula shadow-nebula inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-xs font-bold text-white transition hover:opacity-95"
            >
              Quay lại ngân hàng câu hỏi
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <QuestionFormScreen key={question.id} questionId={question.id} initialValues={initialValues} />;
}
