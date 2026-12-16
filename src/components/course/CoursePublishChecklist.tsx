import React from "react";
import { CourseDetailExtended } from "@/hooks/useCourse";
import {
  CheckCircle,
  ShieldCheck,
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

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* 1. Main Card: Điều kiện xuất bản khóa học */}
      <div className="bg-white p-6 rounded-2xl shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
          <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
            <ShieldCheck size={18} weight="fill" className="text-purple-600" />
            <span>Điều kiện xuất bản khóa học</span>
          </h3>
          <span
            className={`text-xs font-semibold ${
              isAllPassed ? "text-emerald-600" : "text-amber-600"
            }`}
          >
            {missingStatus ? "Chưa đủ dữ liệu để kết luận" : `${passedCount}/3 Điều kiện Đạt`}
          </span>
        </div>

        <div className="divide-y divide-neutral-100">
          {/* Tiêu chí 1: Số chương và bài học */}
          <div className="py-4 flex items-center justify-between gap-6">
            <div className="flex items-start gap-3.5 flex-1 min-w-0">
              {hasChapterAndLesson ? (
                <CheckCircle size={20} weight="fill" className="text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <WarningCircle size={20} weight="fill" className="text-rose-500 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 min-w-0">
                <h4 className="text-xs font-bold text-neutral-900 leading-snug">
                  Đã tạo tối thiểu 01 chương và có nội dung bài học
                </h4>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Cần có ít nhất một chương chứa bài học.
                </p>
              </div>
            </div>
            <div className="shrink-0 w-64 flex justify-end">
              <span
                className={`w-full text-center inline-flex items-center justify-center text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  hasChapterAndLesson
                    ? "text-emerald-700 bg-emerald-50"
                    : "text-rose-700 bg-rose-50"
                }`}
              >
                {hasChapterAndLesson
                  ? `[✓] ${chapterCount} chương | ${totalLessons} bài học`
                  : chapterCount === 0
                  ? "[!] Chưa có chương/bài"
                  : `[!] ${chapterCount} chương | Chưa có bài học`}
              </span>
            </div>
          </div>

          {/* Tiêu chí 2: Pipeline video Whisper STT & Vector pgvector */}
          <div className="py-4 flex items-center justify-between gap-6">
            <div className="flex items-start gap-3.5 flex-1 min-w-0">
              {missingStatus ? (
                <WarningCircle size={20} className="shrink-0 text-neutral-500" />
              ) : isVideoReady ? (
                <CheckCircle size={20} weight="fill" className="text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <WarningCircle size={20} weight="fill" className="text-rose-500 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 min-w-0">
                <h4 className="text-xs font-bold text-neutral-900 leading-snug">
                  100% video bài giảng đã tạo phụ đề và đồng bộ Trợ giảng AI
                </h4>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Hệ thống sẽ kiểm tra video bắt buộc khi xuất bản.
                </p>
              </div>
            </div>
            <div className="shrink-0 w-64 flex justify-end">
              <span
                className={`w-full text-center inline-flex items-center justify-center text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  missingStatus
                    ? "text-neutral-600 bg-neutral-100"
                    : isVideoReady
                    ? "text-emerald-700 bg-emerald-50"
                    : "text-rose-700 bg-rose-50"
                }`}
              >
                {totalVideos === 0
                  ? "[!] Chưa có video bài giảng"
                  : missingStatus
                  ? "Chưa có đủ trạng thái video"
                  : isVideoReady
                  ? `[✓] ${readyVideoCount}/${totalVideos} video hoàn tất`
                  : `[!] Video chưa hoàn tất (${readyVideoCount}/${totalVideos})`}
              </span>
            </div>
          </div>

          {/* Tiêu chí 3: Giảng viên & Giá bán */}
          <div className="py-4 flex items-center justify-between gap-6">
            <div className="flex items-start gap-3.5 flex-1 min-w-0">
              {hasInstructorAndPrice ? (
                <CheckCircle size={20} weight="fill" className="text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <WarningCircle size={20} weight="fill" className="text-rose-500 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 min-w-0">
                <h4 className="text-xs font-bold text-neutral-900 leading-snug">
                  Đã thiết lập giảng viên phụ trách và cấu hình giá bán
                </h4>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Cần chọn giảng viên và nhập giá từ 0 đồng.
                </p>
              </div>
            </div>
            <div className="shrink-0 w-64 flex justify-end">
              <span
                className={`w-full text-center break-words text-xs font-semibold px-3 py-2 rounded-lg ${
                  hasInstructorAndPrice
                    ? "text-emerald-700 bg-emerald-50"
                    : "text-rose-700 bg-rose-50"
                }`}
              >
                {hasInstructorAndPrice
                  ? `[✓] ${course.instructorName || "Giảng viên"} | ${
                      course.priceVnd === 0
                        ? "Miễn phí"
                        : `${course.priceVnd.toLocaleString("vi-VN")}đ`
                    }`
                  : "[!] Chưa đủ thông tin"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
