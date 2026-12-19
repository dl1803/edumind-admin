import React, { useState } from "react";
import Image from "next/image";
import { Check, Image as ImageIcon, User } from "@phosphor-icons/react";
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
    <div className="grid items-start gap-4 text-sm leading-[22px] text-neutral-900 [overflow-wrap:anywhere] sm:gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="min-w-0 space-y-4 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold leading-[26px]">{heading}</h2>
        <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,42%)_minmax(0,1fr)] sm:gap-6">
          <div className="relative flex aspect-video w-full max-w-80 items-center justify-center overflow-hidden rounded-lg bg-primary-100 text-primary-700">
            {course.thumbnailUrl && failedImage !== course.thumbnailUrl ? (
              <Image
                src={course.thumbnailUrl}
                alt={course.title}
                fill
                sizes="320px"
                className="object-cover"
                unoptimized
                onError={() => setFailedImage(course.thumbnailUrl)}
              />
            ) : (
              <ImageIcon size={32} aria-label={course.thumbnailUrl ? "Không tải được ảnh bìa" : "Chưa có ảnh bìa"} role="img" />
            )}
          </div>
          <dl className="divide-y divide-neutral-200 border-b border-neutral-200 font-medium tabular-nums [&>div]:grid [&>div]:grid-cols-[minmax(0,32%)_minmax(0,1fr)] [&>div]:items-center [&>div]:gap-3 [&>div]:py-3 [&_dt]:font-normal [&_dt]:text-neutral-600">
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
            <div>
              <dt>Giá bán</dt>
              <dd>{formatPrice(course.priceVnd)}</dd>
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
            {course.description || "Chưa có mô tả cho khóa học này."}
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
