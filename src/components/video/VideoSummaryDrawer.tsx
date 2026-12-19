"use client";

import { useEffect, useRef } from "react";
import {
  BookmarkSimple,
  Clock,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import type { VideoListItem } from "@/types/video.types";

interface VideoSummaryDrawerProps {
  video: Pick<VideoListItem, "videoTitle" | "lessonTitle" | "courseTitle"> | null;
  isOpen: boolean;
  onClose: () => void;
}

export function VideoSummaryDrawer({ video, isOpen, onClose }: VideoSummaryDrawerProps) {
  const panel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = panel.current;
    if (!isOpen || !element) return;
    const trigger = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [isOpen]);

  if (!isOpen || !video) return null;

  return (
    <dialog
      ref={panel}
      aria-labelledby="summary-title"
      onCancel={onClose}
      onClick={onClose}
      className="fixed inset-y-0 right-0 !my-0 ml-auto h-[100dvh] max-h-none w-full max-w-lg bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/50"
    >
      <div className="flex h-full flex-col" onClick={(event) => event.stopPropagation()}>
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-neutral-200 p-4 sm:p-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="grad-nebula grid size-10 shrink-0 place-items-center rounded-lg text-white">
              <Sparkle size={18} weight="fill" />
            </div>
            <div>
            <h2 id="summary-title" className="flex flex-wrap items-center gap-2 text-base font-semibold">
              <span>Tóm tắt bài giảng</span>
                <span className="rounded-md bg-primary-100 px-2 py-1 text-xs font-medium text-primary-800">
                Dữ liệu mẫu
                </span>
            </h2>
              <p className="mt-1 text-sm leading-[22px] text-neutral-600 [overflow-wrap:anywhere]">
                {video.videoTitle || video.lessonTitle} {video.courseTitle ? `• ${video.courseTitle}` : ""}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng tóm tắt" className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-neutral-100">
            <X size={20} />
          </button>
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 text-sm leading-[22px] sm:p-6">
          <p className="rounded-lg bg-blue-50 p-4 text-blue-900">Nội dung và mốc thời gian dưới đây chỉ để minh họa. Hệ thống chưa tạo tóm tắt từ video này.</p>
          <div className="flex items-start gap-3 rounded-xl bg-primary-50 p-4">
            <Sparkle size={16} weight="fill" className="text-primary-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-primary-950">Tổng quan nội dung chính</p>
              <p className="text-neutral-700 leading-relaxed">
                Bài học này hướng dẫn các khái niệm nền tảng, thiết lập môi trường và cấu trúc dữ liệu cốt lõi. Học viên sẽ nắm được cách ứng dụng thực chiến qua các ví dụ mã nguồn mẫu kèm chú thích chi tiết.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-neutral-900 text-sm flex items-center gap-2">
              <Clock size={16} className="text-primary-600" />
              <span>Mốc thời gian &amp; Điểm kiến thức quan trọng</span>
            </h4>

            <div className="space-y-2.5">
              <div className="p-3 bg-neutral-50 hover:bg-primary-50/40 border border-neutral-200/80 rounded-xl transition flex items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-primary-100 text-primary-700 font-mono font-bold text-xs tabular-nums">
                      00:00
                    </span>
                    <span className="font-bold text-neutral-900">1. Giới thiệu mục tiêu và cấu trúc bài</span>
                  </div>
                  <p className="text-neutral-600 text-sm leading-[22px]">
                    Tổng kết lộ trình học, chuẩn bị công cụ và thiết lập môi trường thực hành.
                  </p>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 hover:bg-primary-50/40 border border-neutral-200/80 rounded-xl transition flex items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-primary-100 text-primary-700 font-mono font-bold text-xs tabular-nums">
                      03:16
                    </span>
                    <span className="font-bold text-neutral-900">2. Khái niệm cốt lõi &amp; Phân tích ví dụ mẫu</span>
                  </div>
                  <p className="text-neutral-600 text-sm leading-[22px]">
                    Đi sâu vào các phương thức xử lý dữ liệu, tối ưu hóa vòng lặp và xử lý ngoại lệ an toàn.
                  </p>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 hover:bg-primary-50/40 border border-neutral-200/80 rounded-xl transition flex items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-primary-100 text-primary-700 font-mono font-bold text-xs tabular-nums">
                      08:46
                    </span>
                    <span className="font-bold text-neutral-900">3. Thực hành &amp; Bài tập củng cố</span>
                  </div>
                  <p className="text-neutral-600 text-sm leading-[22px]">
                    Viết mã thực tế, kiểm tra đầu ra và các lưu ý tránh bẫy lỗi thường gặp khi triển khai hệ thống.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-neutral-900 text-sm flex items-center gap-2">
              <BookmarkSimple size={16} className="text-primary-600" />
              <span>Ghi chú quan trọng cho giảng viên</span>
            </h4>
            <ul className="list-disc pl-5 space-y-1 text-neutral-600 leading-[22px] text-sm">
              <li>Kiểm tra lại các thuật ngữ chuyên môn trong phụ đề.</li>
              <li>Đối chiếu từng mốc thời gian với lời giảng trong video.</li>
            </ul>
          </div>
        </div>

        <div className="flex shrink-0 justify-end border-t border-neutral-200 p-4 text-sm">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg bg-primary-700 px-4 font-medium text-white hover:bg-primary-800"
          >
            Đóng cửa sổ
          </button>
        </div>
      </div>
    </dialog>
  );
}

