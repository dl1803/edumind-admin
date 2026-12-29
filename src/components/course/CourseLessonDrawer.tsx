import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ExtendedLesson } from "@/hooks/useCourse";
import { X, ArrowSquareOut, Check } from "@phosphor-icons/react";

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

  const closeButton = useRef<HTMLButtonElement>(null);
  const doneButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mounted || !open || !lesson) return;
    const previousFocus = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      if (e.shiftKey && document.activeElement === closeButton.current) {
        e.preventDefault();
        doneButton.current?.focus();
      } else if (!e.shiftKey && document.activeElement === doneButton.current) {
        e.preventDefault();
        closeButton.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
    };
  }, [mounted, open, lesson, onClose]);

  if (!mounted || !open || !lesson) return null;

  const preview = lesson.isPreview ?? lesson.isFreeTrial;
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black/30" aria-hidden="true" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-lesson-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-[480px] flex-col bg-white text-neutral-900 shadow-[0_12px_32px_rgba(0,0,0,.16)] motion-safe:animate-slide-in-right"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-neutral-200 px-4 py-3 sm:px-6">
          <h2 id="course-lesson-title" className="mr-auto text-lg font-semibold leading-[26px]">Chi tiết Bài học</h2>
          <span className="rounded-md bg-neutral-100 px-2 py-1 text-xs font-medium leading-[18px]">Chỉ xem</span>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100 focus-visible:outline-primary-700"
            aria-label="Đóng chi tiết bài học"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2 text-sm leading-[22px] [overflow-wrap:anywhere] sm:px-6">
          <dl className="divide-y divide-neutral-200 border-b border-neutral-200 [&>div]:grid [&>div]:grid-cols-[minmax(0,32%)_minmax(0,1fr)] [&>div]:gap-3 [&>div]:py-4 [&_dt]:text-neutral-600">
            <div>
              <dt>Tên bài học</dt>
              <dd className="font-medium">{chapterOrder}.{lessonOrder ?? 1} · {lesson.title}</dd>
            </div>
            <div>
              <dt>Chương</dt>
              <dd className="font-medium">{chapterTitle || `Chương ${chapterOrder}`}</dd>
            </div>
            {(lesson.description || lesson.learningObjective) && (
              <div>
                <dt>{lesson.description ? "Mô tả bài học" : "Mục tiêu"}</dt>
                <dd className="whitespace-pre-line">{lesson.description || lesson.learningObjective}</dd>
              </div>
            )}
            {lesson.videoFileName && (
              <div>
                <dt>Video bài giảng</dt>
                <dd className="font-mono text-[13px] leading-5">{lesson.videoFileName}</dd>
              </div>
            )}
            {lesson.durationSeconds != null && (
              <div>
                <dt>Thời lượng</dt>
                <dd className="font-mono text-[13px] leading-5">
                  {Math.floor(lesson.durationSeconds / 60)}:{String(lesson.durationSeconds % 60).padStart(2, "0")}
                </dd>
              </div>
            )}
            <div>
              <dt>Học thử</dt>
              <dd>{preview == null ? "—" : preview ? "Có" : "Không"}</dd>
            </div>
            <div>
              <dt>Đồng bộ AI</dt>
              <dd>{lesson.pipelineStatus === "READY" || lesson.pipelineStatus === "COMPLETED"
                ? "Đã đồng bộ AI"
                : lesson.pipelineStatus === "FAILED" ? "Xử lý thất bại"
                : lesson.pipelineStatus === "PROCESSING" ? "Đang xử lý"
                : "Chưa có thông tin xử lý video"}</dd>
            </div>
            {lesson.quizTitle && (
              <div>
                <dt>Bài kiểm tra</dt>
                <dd>{lesson.quizTitle}</dd>
              </div>
            )}
          </dl>
          <Link href="/videos" className="my-2 inline-flex min-h-10 items-center gap-2 font-medium text-primary-700 hover:underline focus-visible:outline-primary-700">
            Xem kho video <ArrowSquareOut size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-neutral-200 p-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-neutral-300 px-4 text-sm font-medium hover:bg-neutral-50 focus-visible:outline-primary-700"
          >
            Đóng
          </button>
          <button
            ref={doneButton}
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800 focus-visible:outline-primary-700 active:bg-primary-900"
          >
            <Check size={16} aria-hidden="true" />
            <span>Hoàn tất xem</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
