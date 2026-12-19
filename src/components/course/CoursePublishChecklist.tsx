import React from "react";
import { cn } from "@/lib/utils";
import { CourseDetailExtended } from "@/hooks/useCourse";
import {
  CheckCircle,
  Clock,
  XCircle,
  WarningCircle,
} from "@phosphor-icons/react";

interface CoursePublishChecklistProps {
  course: CourseDetailExtended;
  onTogglePublish?: () => void;
}

export function CoursePublishChecklist({
  course,
}: CoursePublishChecklistProps) {
  // 1. Tiêu chí 1: Đã tạo tối thiểu 01 chương và có nội dung bài học
  const chapters = course.chapters || [];
  const chapterCount = chapters.length;
  const allLessons = chapters.flatMap((c) => c.lessons || []);
  const totalLessons = allLessons.length > 0 ? allLessons.length : (course.lessonCount || 0);
  const hasChapterAndLesson = chapterCount > 0 && totalLessons > 0;

  // 2. Tiêu chí 2: 100% video bài giảng đã tạo phụ đề và đồng bộ Trợ giảng AI
  // Khóa học phải có bài học thì mới có video để xét trạng thái sẵn sàng
  const totalVideos = allLessons.length;
  const readyVideoCount = allLessons.filter(
    (l) => l.pipelineStatus === "READY" || l.pipelineStatus === "COMPLETED"
  ).length;
  const missingStatus = allLessons.some(lesson => !lesson.pipelineStatus);
  const isVideoReady = totalVideos > 0 && readyVideoCount === totalVideos;

  // 3. Tiêu chí 3: Đã thiết lập giảng viên phụ trách và cấu hình giá bán
  const hasInstructorAndPrice =
    Boolean(course.instructorId) &&
    typeof course.priceVnd === "number" &&
    course.priceVnd >= 0;

  const passedCount =
    (hasChapterAndLesson ? 1 : 0) + (isVideoReady ? 1 : 0) + (hasInstructorAndPrice ? 1 : 0);
  const isAllPassed = passedCount === 3;

  const conditions = [
    {
      label: "Đã tạo tối thiểu 01 chương và có nội dung bài học",
      passed: hasChapterAndLesson,
      detail: hasChapterAndLesson
        ? `${chapterCount} chương | ${totalLessons} bài học`
        : chapterCount === 0
        ? "[!] Chưa có chương/bài"
        : `${chapterCount} chương | Chưa có bài học`,
      hint: "Cần có ít nhất một chương chứa bài học.",
    },
    {
      label: "100% video bài giảng đã tạo phụ đề và đồng bộ Trợ giảng AI",
      passed: isVideoReady,
      unknown: missingStatus,
      detail: totalVideos === 0
        ? "[!] Chưa có video bài giảng"
        : missingStatus
        ? "Chưa có đủ trạng thái video"
        : isVideoReady
        ? `${readyVideoCount}/${totalVideos} video hoàn tất`
        : `Video chưa hoàn tất (${readyVideoCount}/${totalVideos})`,
      hint: "Hệ thống sẽ kiểm tra video bắt buộc khi xuất bản.",
    },
    {
      label: "Đã thiết lập giảng viên phụ trách và cấu hình giá bán",
      passed: hasInstructorAndPrice,
      detail: hasInstructorAndPrice
        ? `${course.instructorName || "Giảng viên"} | ${course.priceVnd === 0 ? "Miễn phí" : `${course.priceVnd.toLocaleString("vi-VN")}đ`}`
        : "Chưa đủ thông tin",
      hint: "Cần chọn giảng viên và nhập giá từ 0 đồng.",
    },
  ];

  return (
    <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 text-neutral-900 [overflow-wrap:anywhere] sm:p-6">
      <h2 className="text-lg font-semibold leading-[26px]">Điều kiện xuất bản khóa học</h2>
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-base font-semibold tabular-nums">
          {missingStatus ? "Chưa đủ dữ liệu để kết luận" : `${passedCount}/3 Điều kiện Đạt`}
        </p>
        <progress
          aria-label="Số điều kiện đã đạt"
          max={3}
          value={passedCount}
          className="h-2 w-full max-w-60 overflow-hidden rounded-full bg-neutral-200 [&::-moz-progress-bar]:bg-primary-700 [&::-webkit-progress-bar]:bg-neutral-200 [&::-webkit-progress-value]:bg-primary-700"
        />
      </div>
      <ul className="divide-y divide-neutral-200 border-t border-neutral-200">
        {conditions.map(({ label, passed, unknown, detail, hint }) => {
          const Icon = unknown ? Clock : passed ? CheckCircle : XCircle;
          const tone = unknown ? "text-warning-700" : passed ? "text-success-700" : "text-error-700";
          return (
            <li key={label} className="flex flex-wrap items-start gap-3 py-5 text-sm leading-[22px]">
              <Icon size={20} className={cn("shrink-0", tone)} aria-hidden="true" />
              <div className="min-w-0 flex-1 space-y-1 max-sm:basis-3/4">
                <h3 className="font-medium">{label}</h3>
                <p className="tabular-nums text-neutral-600">{detail}</p>
                {!passed && <p className="text-xs leading-[18px] text-neutral-600">{hint}</p>}
              </div>
              <span className={cn(
                "rounded-md px-2 py-1 text-xs font-medium leading-[18px] max-sm:ml-8",
                tone,
                unknown ? "bg-warning-100" : passed ? "bg-success-100" : "bg-error-100"
              )}>
                {unknown ? "Chưa đủ dữ liệu" : passed ? "Đạt" : "Chưa đạt"}
              </span>
            </li>
          );
        })}
      </ul>
      <div className={cn(
        "flex items-start gap-3 rounded-lg p-4 text-sm leading-[22px]",
        isAllPassed ? "bg-success-100" : "bg-warning-100"
      )}>
        {isAllPassed
          ? <CheckCircle size={20} className="shrink-0 text-success-700" aria-hidden="true" />
          : <WarningCircle size={20} className="shrink-0 text-warning-700" aria-hidden="true" />}
        <p>
          {missingStatus ? "Cần thêm dữ liệu xử lý video để đánh giá điều kiện xuất bản."
            : isAllPassed ? "Khóa học đã đạt cả ba điều kiện."
            : "Khóa học chưa đủ điều kiện xuất bản."}
          {" "}Để thay đổi trạng thái khóa học, chọn Chỉnh sửa thông tin.
        </p>
      </div>
    </section>
  );
}
