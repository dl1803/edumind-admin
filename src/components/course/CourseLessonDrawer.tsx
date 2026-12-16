import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ExtendedLesson } from "@/hooks/useCourse";
import { X, FilmStrip, Check } from "@phosphor-icons/react";

interface CourseLessonDrawerProps {
  lesson: ExtendedLesson | null;
  chapterTitle?: string;
  chapterOrder?: number;
  lessonOrder?: number;
  open: boolean;
  onClose: () => void;
}

export function CourseLessonDrawer({
  lesson,
  chapterTitle,
  chapterOrder = 1,
  lessonOrder,
  open,
  onClose,
}: CourseLessonDrawerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!mounted || !open || !lesson) return null;

  return createPortal(
    <div className="fixed inset-0 m-0 p-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-neutral-900/40 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      <div className="absolute right-0 top-0 bottom-0 w-full max-w-[520px] bg-white shadow-2xl z-40 flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center text-xs font-bold font-mono shadow-2xs">
              {chapterOrder}.{lessonOrder ?? 1}
            </span>
            <div>
              <h3 className="text-sm font-bold text-neutral-900">Chi tiết Bài học</h3>
              <p className="text-[11px] text-neutral-500">
                {chapterTitle || `Chương ${chapterOrder}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 flex items-center justify-center transition"
            title="Đóng Drawer"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-neutral-800">
          {/* Tên bài học */}
          <div>
            <label className="font-bold text-neutral-800 block mb-1.5">
              Tên bài học <span className="text-red-500">*</span>
            </label>
            <div className="p-3 bg-neutral-50 rounded-xl font-semibold text-neutral-900">
              {lesson.title}
            </div>
          </div>

          {lesson.learningObjective && <p>{lesson.learningObjective}</p>}
          <div className="space-y-3 rounded-xl bg-neutral-50 p-4 text-sm leading-[22px]">
            <h4 className="flex items-center gap-2 text-base font-semibold text-neutral-900">
              <FilmStrip size={20} className="text-primary-700" />
              Video bài giảng
            </h4>
            {lesson.videoFileName && <p className="break-all">{lesson.videoFileName}</p>}
            {lesson.durationSeconds != null && (
              <p>Thời lượng {Math.floor(lesson.durationSeconds / 60)}:{String(lesson.durationSeconds % 60).padStart(2, "0")}</p>
            )}
            <p>{lesson.pipelineStatus === "READY" || lesson.pipelineStatus === "COMPLETED"
              ? "Đã đồng bộ AI"
              : lesson.pipelineStatus === "FAILED" ? "Xử lý thất bại"
              : lesson.pipelineStatus === "PROCESSING" ? "Đang xử lý"
              : "Chưa có thông tin xử lý video"}</p>
            <Link href="/videos" className="block font-medium text-primary-700 hover:underline">
              Xem kho video
            </Link>
          </div>
          {lesson.quizTitle && <p>{lesson.quizTitle}</p>}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-neutral-200 text-neutral-700 text-xs font-semibold hover:bg-neutral-50 transition cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl text-white grad-nebula shadow-nebula text-xs font-bold hover:opacity-95 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Check size={14} weight="bold" />
            <span>Hoàn tất xem</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
