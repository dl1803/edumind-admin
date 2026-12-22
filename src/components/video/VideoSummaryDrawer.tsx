"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  ArrowClockwise,
  BookmarkSimple,
  Clock,
  Sparkle,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { formatDateTime } from "@/lib/utils";
import { videoService } from "@/services/video.service";
import type { LessonSummary, VideoListItem } from "@/types/video.types";

interface VideoSummaryDrawerProps {
  video: Pick<VideoListItem, "videoId" | "lessonId" | "videoTitle" | "lessonTitle" | "courseTitle"> | null;
  isOpen: boolean;
  isMock: boolean;
  onClose: () => void;
}

function formatSeconds(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function extractSummaryErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const backendMessage = error.response?.data?.error?.message;
    if (typeof backendMessage === "string" && backendMessage.trim()) {
      return backendMessage;
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return "Không thể tải bản tóm tắt bài giảng. Vui lòng thử lại.";
}

export function VideoSummaryDrawer({ video, isOpen, isMock, onClose }: VideoSummaryDrawerProps) {
  const panel = useRef<HTMLDialogElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [summary, setSummary] = useState<LessonSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lessonId = video?.lessonId?.trim() ?? "";

  const loadSummary = useCallback(
    async (targetLessonId: string, forceRegenerate: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setIsRegenerating(forceRegenerate);
      setError(null);

      try {
        const result = await videoService.summarizeLesson(
          targetLessonId,
          { scope: "full", forceRegenerate },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setSummary(result);
        }
      } catch (err) {
        if (controller.signal.aborted || (axios.isAxiosError(err) && err.code === "ERR_CANCELED")) {
          return;
        }
        setError(extractSummaryErrorMessage(err));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRegenerating(false);
        }
      }
    },
    []
  );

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

  useEffect(() => {
    if (!isOpen || isMock || !lessonId) {
      abortRef.current?.abort();
      setSummary(null);
      setError(null);
      setIsLoading(false);
      setIsRegenerating(false);
      return;
    }

    setSummary(null);
    void loadSummary(lessonId, false);

    return () => {
      abortRef.current?.abort();
    };
  }, [isOpen, isMock, lessonId, loadSummary]);

  if (!isOpen || !video) return null;

  const canSummarizeReal = !isMock && Boolean(lessonId);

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
          ) : !canSummarizeReal ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 py-8 text-center">
              <div className="grid size-12 place-items-center rounded-full bg-primary-50 text-primary-700">
                <BookmarkSimple size={24} />
              </div>
              <p className="font-medium text-neutral-700">Bài giảng này chưa có bản tóm tắt.</p>
            </div>
          ) : isLoading ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 py-8 text-center">
              <span className="size-8 animate-spin rounded-full border-2 border-primary-600 border-t-transparent motion-reduce:animate-none" />
              <p className="font-medium text-neutral-700">
                {isRegenerating ? "Đang tạo lại bản tóm tắt..." : "Đang tải bản tóm tắt bài giảng..."}
              </p>
            </div>
          ) : error ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-8 text-center">
              <div className="grid size-12 place-items-center rounded-full bg-error-100 text-error-700">
                <WarningCircle size={24} weight="fill" />
              </div>
              <p role="alert" className="max-w-sm text-sm text-error-700 [overflow-wrap:anywhere]">
                {error}
              </p>
              <button
                type="button"
                onClick={() => void loadSummary(lessonId, false)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <ArrowClockwise size={16} />
                <span>Thử lại</span>
              </button>
            </div>
          ) : !summary || !summary.summary.trim() ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 py-8 text-center">
              <div className="grid size-12 place-items-center rounded-full bg-primary-50 text-primary-700">
                <BookmarkSimple size={24} />
              </div>
              <p className="font-medium text-neutral-700">Bài giảng này chưa có bản tóm tắt.</p>
            </div>
          ) : (
            <RealLessonSummary summary={summary} />
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-neutral-200 p-4 text-sm">
          {canSummarizeReal ? (
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void loadSummary(lessonId, true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-primary-300 bg-white px-4 font-medium text-primary-700 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ArrowClockwise size={16} className={isRegenerating ? "animate-spin motion-reduce:animate-none" : ""} />
              <span>{isRegenerating ? "Đang tạo lại..." : "Tạo lại"}</span>
            </button>
          ) : (
            <span />
          )}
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

function RealLessonSummary({ summary }: { summary: LessonSummary }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
        {summary.generatedAt && (
          <span className="rounded-md bg-neutral-100 px-2 py-1">
            Tạo lúc: {formatDateTime(summary.generatedAt)}
          </span>
        )}
        {summary.isCached && (
          <span className="rounded-md bg-primary-50 px-2 py-1 font-medium text-primary-700">
            Từ bộ nhớ đệm
          </span>
        )}
        {summary.dailyLimit > 0 && (
          <span className="rounded-md bg-neutral-100 px-2 py-1 tabular-nums">
            Còn {summary.summariesRemaining}/{summary.dailyLimit} lượt hôm nay
          </span>
        )}
      </div>

      <div className="flex items-start gap-3 rounded-xl bg-primary-50 p-4">
        <Sparkle size={16} weight="fill" className="mt-1 shrink-0 text-primary-600" />
        <div className="min-w-0 space-y-1">
          <h3 className="font-semibold text-primary-950">Nội dung tóm tắt</h3>
          <p className="whitespace-pre-wrap text-neutral-800 [overflow-wrap:anywhere]">
            {summary.summary}
          </p>
        </div>
      </div>

      {summary.keyTimestamps.length > 0 && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 font-semibold">
            <Clock size={16} className="text-primary-600" />
            Các mốc nội dung
          </h3>
          <ol className="space-y-2">
            {summary.keyTimestamps.map((item, index) => (
              <li
                key={`${item.startTime}-${item.endTime}-${index}`}
                className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3"
              >
                <span className="shrink-0 rounded-md bg-primary-100 px-2 py-1 font-mono text-xs tabular-nums text-primary-700">
                  {formatSeconds(item.startTime)} – {formatSeconds(item.endTime)}
                </span>
                <span className="min-w-0 font-medium text-neutral-800 [overflow-wrap:anywhere]">
                  {item.label}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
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

