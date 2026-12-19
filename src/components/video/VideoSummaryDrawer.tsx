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
  video: Pick<VideoListItem, "videoId" | "videoTitle" | "lessonTitle" | "courseTitle"> | null;
  isOpen: boolean;
  isMock: boolean;
  onClose: () => void;
}

export function VideoSummaryDrawer({ video, isOpen, isMock, onClose }: VideoSummaryDrawerProps) {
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
              <h2 id="summary-title" className="text-base font-semibold">Tóm tắt bài giảng</h2>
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
          {isMock && video.videoId === "vid-01" ? (
            <MockLessonSummary />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 py-8 text-center">
              <div className="grid size-12 place-items-center rounded-full bg-primary-50 text-primary-700">
                <BookmarkSimple size={24} />
              </div>
              <p className="font-medium text-neutral-700">Bài giảng này chưa có bản tóm tắt.</p>
            </div>
          )}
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

function MockLessonSummary() {
  const milestones = [
    ["00:33", "Cài đặt Python 3.11", "Tải Python từ python.org, thêm Python vào PATH rồi kiểm tra phiên bản bằng lệnh python --version."],
    ["02:05", "Thiết lập Visual Studio Code", "Cài tiện ích Python của Microsoft và chạy tệp hello.py trong Terminal."],
    ["04:47", "Biến và kiểu dữ liệu", "Đặt tên biến, phân biệt các kiểu dữ liệu và kiểm tra kiểu bằng hàm type()."],
    ["06:51", "Nhập dữ liệu từ bàn phím", "Dùng input() để nhận chuỗi, sau đó chuyển sang số bằng int() hoặc float() trước khi tính toán."],
  ];

  return (
    <>
      <div className="flex items-start gap-3 rounded-xl bg-primary-50 p-4">
        <Sparkle size={16} weight="fill" className="mt-1 shrink-0 text-primary-600" />
        <div className="space-y-1">
          <h3 className="font-semibold text-primary-950">Tổng quan bài giảng</h3>
          <p className="text-neutral-700">
            Học viên cài đặt Python và Visual Studio Code, chạy chương trình đầu tiên và thực hành xử lý dữ liệu nhập từ bàn phím.
          </p>
        </div>
      </div>
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <Clock size={16} className="text-primary-600" />
          Các mốc nội dung
        </h3>
        <ol className="space-y-2">
          {milestones.map(([time, title, description]) => (
            <li key={time} className="space-y-1 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
              <h4 className="flex items-start gap-2 font-semibold">
                <span className="rounded-md bg-primary-100 px-2 py-1 font-mono text-xs tabular-nums text-primary-700">{time}</span>
                {title}
              </h4>
              <p className="text-neutral-600">{description}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="space-y-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <BookmarkSimple size={16} className="text-primary-600" />
          Bài tập cuối bài
        </h3>
        <p className="text-neutral-600">Viết chương trình nhận chiều dài và chiều rộng từ bàn phím rồi tính diện tích hình chữ nhật.</p>
      </div>
    </>
  );
}

