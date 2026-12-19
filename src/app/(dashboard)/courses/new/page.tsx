"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CourseForm, CourseFormRef } from "@/components/course/CourseForm";
import { useSaveCourse } from "@/hooks/useCourses";
import { CourseFormValues } from "@/types/course.types";
import { PageHeader } from "@/components/layout/PageHeader";
import { TopBarContent } from "@/context/TopBarContext";
import { ArrowLeft, CaretRight } from "@phosphor-icons/react";

export default function NewCoursePage() {
  const router = useRouter();
  const formRef = useRef<CourseFormRef>(null);
  const { save, isPending, error, savedDraftId } = useSaveCourse();

  const handleCreate = async (values: CourseFormValues) => {
    try {
      await save(values);
      router.push("/courses");
    } catch {
      // Form giữ bản nhập và hiển thị lỗi từ mutation.
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
      <TopBarContent
        breadcrumb={
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <Link href="/courses" className="shrink-0 text-neutral-600 hover:text-primary-700">
              Khóa học
            </Link>
            <CaretRight size={16} aria-hidden="true" className="hidden shrink-0 text-neutral-500 sm:block" />
            <Link href="/courses" className="hidden shrink-0 text-neutral-600 hover:text-primary-700 sm:block">
              Danh sách khóa học
            </Link>
            <CaretRight size={16} aria-hidden="true" className="shrink-0 text-neutral-500" />
            <span className="truncate font-medium text-neutral-900">Tạo khóa học mới</span>
          </div>
        }
      />
      <PageHeader
        title="Tạo khóa học mới"
        description="Nhập thông tin khóa học và sắp xếp chương, bài giảng."
        actions={
          <button
            type="button"
            onClick={() => formRef.current?.requestCancel()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-50 focus-visible:outline-primary-700"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Về danh sách</span>
          </button>
        }
      />

      <CourseForm
        ref={formRef}
        onSubmit={handleCreate}
        isSubmitting={isPending}
        saveError={error}
        savedDraftId={savedDraftId}
      />
    </div>
  );
}
