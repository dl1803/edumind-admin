import React, { useState } from "react";
import Image from "next/image";
import { BookOpen, Check, Image as ImageIcon, Tag, User } from "@phosphor-icons/react";
import { CourseDetailExtended } from "@/hooks/useCourse";
import { EnrollmentStats } from "./EnrollmentStats";
import { StatusText } from "@/components/ui/StatusText";
import { cn } from "@/lib/utils";

interface CourseInfoCardProps {
  course: CourseDetailExtended;
  heading?: string;
}

export function CourseStatusBadge({ course }: Pick<CourseInfoCardProps, "course">) {
  if (course.hasPublicationStatus === false) return null;
  return (
    <StatusText
      status={course.status}
      className={cn(
        "gap-1 rounded-md bg-neutral-100 px-2 py-1 leading-[18px] [&_svg]:text-current",
        course.status === "PUBLISHED" && "bg-success-100 text-success-700",
        course.status === "DRAFT" && "bg-warning-100 text-warning-700"
      )}
    />
  );
}

function stripHtmlText(raw?: string): string {
  if (!raw) return "";
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function CourseInfoCard({ course, heading = course.title }: CourseInfoCardProps) {
  const [failedImage, setFailedImage] = useState<string>();
  const formatPrice = (val?: number) => {
    if (typeof val !== "number" || isNaN(val)) return "—";
    return `${val.toLocaleString("vi-VN")}đ`;
  };

  const formattedDate = course.createdAt
    ? new Date(course.createdAt).toLocaleDateString("vi-VN")
    : "—";

  return (
    <div className="grid gap-4 text-sm leading-[22px] text-neutral-900 [overflow-wrap:anywhere] sm:gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
      <section className="min-w-0 space-y-5 rounded-xl border border-primary-200 bg-white bg-gradient-to-b from-primary-50 to-white to-30% p-4 sm:p-6">
        <h2 className="flex items-center gap-3 text-lg font-semibold leading-[26px]">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-700 text-white">
            <BookOpen size={24} weight="duotone" aria-hidden="true" />
          </span>
          {heading}
        </h2>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,42%)_minmax(0,1fr)] sm:gap-6">
          <div className="min-w-0 space-y-3">
            <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-primary-100 via-primary-200 to-info-100 text-primary-800">
              {course.thumbnailUrl && failedImage !== course.thumbnailUrl ? (
                <Image
                  src={course.thumbnailUrl}
                  alt={course.title}
                  fill
                  sizes="(min-width: 640px) 30vw, 100vw"
                  className="object-cover"
                  unoptimized
                  onError={() => setFailedImage(course.thumbnailUrl)}
                />
              ) : (
                <span className="flex flex-col items-center gap-2 text-xs font-medium leading-[18px]">
                  <ImageIcon size={40} weight="duotone" aria-hidden="true" />
                  {course.thumbnailUrl ? "Không tải được ảnh bìa" : "Chưa có ảnh bìa"}
                </span>
              )}
            </div>
            <dl className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-primary-50 px-3 py-3 text-primary-900">
              <dt className="flex items-center gap-2 font-medium">
                <Tag size={20} weight="duotone" aria-hidden="true" />
                Giá bán
              </dt>
              <dd className="ml-auto text-lg font-semibold leading-[26px] tabular-nums">{formatPrice(course.priceVnd)}</dd>
            </dl>
          </div>
          <dl className="grid divide-y divide-neutral-200 font-medium tabular-nums [&>div]:grid [&>div]:grid-cols-[minmax(0,32%)_minmax(0,1fr)] [&>div]:items-center [&>div]:gap-3 [&>div]:py-2 [&_dt]:font-normal [&_dt]:text-neutral-600">
            <div>
              <dt>Danh mục</dt>
              <dd>{course.categoryName || "Chưa có danh mục"}</dd>
            </div>
            <div>
              <dt>Giảng viên</dt>
              <dd className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-100 text-primary-800">
                  <User size={16} aria-hidden="true" />
                </span>
                <span>
                  {course.instructorName || "Chưa phân công"}
                  {course.instructorTitle && (
                    <span className="block text-xs font-normal leading-[18px] text-neutral-600">{course.instructorTitle}</span>
                  )}
                </span>
              </dd>
            </div>
            {course.hasPublicationStatus !== false && (
              <div>
                <dt>Trạng thái</dt>
                <dd><CourseStatusBadge course={course} /></dd>
              </div>
            )}
            <div>
              <dt>Khởi tạo ngày</dt>
              <dd>{formattedDate}</dd>
            </div>
          </dl>
        </div>

        <div className="space-y-3 border-t border-neutral-200 pt-4">
          <h3 className="text-base font-semibold">Mô tả khóa học</h3>
          <p className="whitespace-pre-line text-neutral-700">
            {stripHtmlText(course.description) || "Chưa có mô tả cho khóa học này."}
          </p>
        </div>

        {course.learningOutcomes && course.learningOutcomes.length > 0 && (
          <div className="space-y-3 border-t border-neutral-200 pt-4">
            <h3 className="text-base font-semibold">Mục tiêu &amp; Chuẩn đầu ra</h3>
            <ul className="space-y-2 text-neutral-700">
              {course.learningOutcomes.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Check size={16} aria-hidden="true" className="mt-1 shrink-0 text-success-700" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {course.prerequisites && course.prerequisites.length > 0 && (
          <div className="space-y-3 border-t border-neutral-200 pt-4">
            <h3 className="text-base font-semibold">Yêu cầu tham gia</h3>
            <ul className="list-disc space-y-2 pl-5 text-neutral-700">
              {course.prerequisites.map((req, idx) => <li key={idx}>{req}</li>)}
            </ul>
          </div>
        )}
      </section>
      <EnrollmentStats
        studentCount={course.studentCount}
        chapterCount={course.chapterCount}
        lessonCount={course.lessonCount}
        totalDurationHours={course.totalDurationHours}
      />
    </div>
  );
}
