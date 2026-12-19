"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CourseForm, CourseFormRef } from "@/components/course/CourseForm";
import { useCourseDetail, useSaveCourse } from "@/hooks/useCourses";
import { CourseFormValues } from "@/types/course.types";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { TopBarContent } from "@/context/TopBarContext";
import { ArrowLeft, CaretRight, WarningCircle } from "@phosphor-icons/react";

export default function EditCoursePage() {
  const params = useParams();
  const courseId = params?.id as string;
  const router = useRouter();
  const formRef = useRef<CourseFormRef>(null);

  const { data: course, isLoading, isError } = useCourseDetail(courseId);
  const { save, isPending, error, savedDraftId } = useSaveCourse(courseId, course);

  const handleUpdate = async (values: CourseFormValues) => {
    try {
      await save(values);
      router.push("/courses");
    } catch {
      // Form giữ bản nhập và hiển thị lỗi từ mutation.
    }
  };

  if (isLoading) {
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
              <Skeleton className="h-4 w-32" />
            </div>
          }
        />
        <PageHeader
          title="Chỉnh sửa khóa học"
          actions={
            <Link
              href="/courses"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-50 focus-visible:outline-primary-700"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Về danh sách</span>
            </Link>
          }
        />

        <div className="space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-8 w-full max-w-xs" />
        </div>
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <div className="space-y-6 lg:col-span-4">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-error-100 text-error-700">
            <WarningCircle size={24} aria-hidden="true" />
          </div>
          <PageHeader
            title="Không tìm thấy khóa học"
            description="Khóa học có thể đã bị xóa hoặc thông tin chưa tải được."
          />
          <div className="pt-2">
            <Link
              href="/courses"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800 active:bg-primary-900"
            >
              Quay lại danh sách khóa học
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
            <span className="truncate font-medium text-neutral-900">Chỉnh sửa khóa học</span>
          </div>
        }
      />
      <PageHeader
        title="Chỉnh sửa khóa học"
        description={<span className="[overflow-wrap:anywhere]">{course.title}</span>}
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
        initialValues={course}
        onSubmit={handleUpdate}
        isSubmitting={isPending}
        saveError={error}
        savedDraftId={savedDraftId}
        isEditMode={true}
      />
    </div>
  );
}
