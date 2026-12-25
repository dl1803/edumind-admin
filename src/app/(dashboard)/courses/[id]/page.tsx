"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowClockwise, ArrowLeft, CaretRight, PencilSimple, WarningCircle } from "@phosphor-icons/react";
import { useCourse } from "@/hooks/useCourse";
import { CourseInfoCard, CourseStatusBadge } from "@/components/course/CourseInfoCard";
import { CourseOutlineReadOnly } from "@/components/course/CourseOutlineReadOnly";
import { CoursePublishChecklist } from "@/components/course/CoursePublishChecklist";
import { PageHeader } from "@/components/layout/PageHeader";
import { TopBarContent } from "@/context/TopBarContext";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

const tabs = [
  { key: "tab1", label: "Tổng quan" },
  { key: "tab2", label: "Cấu trúc bài giảng" },
  { key: "tab3", label: "Xuất bản & Điều kiện" },
] as const;
type TabKey = (typeof tabs)[number]["key"];

const breadcrumb = (
  <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
    <Link href="/courses" className="text-neutral-600 hover:text-primary-700">Khóa học</Link>
    <CaretRight size={16} aria-hidden="true" className="text-neutral-500" />
    <span aria-current="page" className="font-medium text-neutral-900">Chi tiết khóa học</span>
  </nav>
);

const actionStyle = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium focus-visible:outline-primary-700 max-sm:w-full";
const primary = cn(actionStyle, "bg-primary-700 text-white hover:bg-primary-800 active:bg-primary-900");
const secondary = cn(actionStyle, "border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50");

export default function CourseDetailPage() {
  const params = useParams();
  const courseId = params?.id as string;

  const { data: course, isLoading, isError, refetch } = useCourse(courseId);

  const [activeTab, setActiveTab] = useState<TabKey>("tab1");

  if (isLoading) {
    return (
      <div role="status" aria-busy="true" className="space-y-6">
        <TopBarContent breadcrumb={breadcrumb} />
        <Skeleton className="h-8 w-2/3 max-w-lg" />
        <div className="flex justify-between gap-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-48" />
        </div>
        <Skeleton className="h-12 w-full" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
        <span className="sr-only">Đang tải thông tin khóa học...</span>
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div role="alert" className="mx-auto max-w-md space-y-4 rounded-xl border border-neutral-200 bg-white p-6 text-center">
        <TopBarContent breadcrumb={breadcrumb} />
        <WarningCircle size={32} aria-hidden="true" className="mx-auto text-error-700" />
        <h1 className="text-[26px] font-bold leading-[34px] text-neutral-900">
          Không tìm thấy thông tin khóa học
        </h1>
        <p className="text-sm leading-[22px] text-neutral-600">
          Hãy thử tải lại hoặc quay về danh sách khóa học.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => refetch()} className={secondary}>
            <ArrowClockwise size={16} aria-hidden="true" /> Thử lại
          </button>
          <Link href="/courses" className={primary}>Về danh sách</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 [overflow-wrap:anywhere] sm:space-y-6">
      <TopBarContent breadcrumb={breadcrumb} />
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="min-w-0">{course.title}</span>
            <CourseStatusBadge course={course} />
          </span>
        }
        description={[
          course.categoryName || "Chưa có danh mục",
          course.instructorName || "Chưa phân công",
          course.createdAt && `Tạo ngày ${new Date(course.createdAt).toLocaleDateString("vi-VN")}`,
        ].filter(Boolean).join(" · ")}
      />

      <div className="grid grid-cols-2 justify-between gap-2 sm:flex max-sm:[&_a]:gap-1 max-sm:[&_a]:px-2 max-sm:[&_a]:text-center">
        <Link href="/courses" className={secondary}>
          <ArrowLeft size={16} className="shrink-0" aria-hidden="true" /> Danh sách khóa học
        </Link>
        <Link href={`/courses/${courseId}/edit`} className={primary}>
          <PencilSimple size={16} className="shrink-0" aria-hidden="true" /> Chỉnh sửa thông tin
        </Link>
      </div>

      <div role="group" aria-label="Thông tin khóa học" className="grid grid-cols-3 overflow-hidden rounded-t-xl border-b border-neutral-200 bg-white">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={activeTab === key}
            aria-controls="course-detail-panel"
            onClick={() => setActiveTab(key)}
            className={cn(
              "min-h-12 border-b-2 px-1 py-2 text-balance text-sm font-medium focus-visible:outline-offset-[-4px] focus-visible:outline-primary-700",
              activeTab === key
                ? "border-primary-700 bg-primary-100/60 text-primary-800"
                : "border-transparent text-neutral-600 hover:bg-primary-50 hover:text-primary-700"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div id="course-detail-panel">
        {activeTab === "tab1" && <CourseInfoCard course={course} heading="Thông tin khóa học" />}
        {activeTab === "tab2" && <CourseOutlineReadOnly chapters={course.chapters} />}
        {activeTab === "tab3" && <CoursePublishChecklist course={course} />}
      </div>
    </div>
  );
}
