"use client";

import { MagnifyingGlass, X } from "@phosphor-icons/react";

interface TranscriptToolbarProps {
  keyword: string;
  onKeywordChange: (value: string) => void;
  totalSegments: number;
  totalWords: number;
  autoScroll: boolean;
  onAutoScrollChange: (value: boolean) => void;
  isEdited?: boolean;
  editedCount?: number;
  isEditing?: boolean;
  statusLabel?: string;
  statusVariant?: "amber" | "purple" | "neutral";
}

export function TranscriptToolbar({
  keyword,
  onKeywordChange,
  totalSegments,
  totalWords,
  autoScroll,
  onAutoScrollChange,
  isEdited = false,
  editedCount,
  isEditing = false,
  statusLabel,
  statusVariant,
}: TranscriptToolbarProps) {
  const resolvedLabel =
    statusLabel ?? (isEdited ? "Đã có chỉnh sửa" : "Bản nhận diện tự động");

  const resolvedVariant =
    statusVariant ?? (isEdited ? "amber" : "purple");

  const badgeClass =
    resolvedVariant === "amber"
      ? "text-amber-800 bg-amber-50 border-amber-200"
      : resolvedVariant === "neutral"
      ? "text-neutral-600 bg-neutral-100 border-neutral-200"
      : "text-primary-700 bg-primary-50 border-primary-200";

  return (
    <div className="shrink-0 space-y-3 border-b border-neutral-200 p-3 sm:p-4">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 basis-56">
          <MagnifyingGlass
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600"
          />
          <input
            id="transcript-search"
            name="transcriptSearch"
            type="text"
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder={
              isEditing
                ? "Tìm từ khóa (tô sáng)..."
                : "Tìm từ khóa trong phụ đề..."
            }
            aria-label="Tìm kiếm trong phụ đề"
            title={
              isEditing
                ? "Đang ở chế độ chỉnh sửa: tìm kiếm chỉ tô sáng từ khóa, không ẩn đoạn"
                : undefined
            }
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-10 text-sm text-neutral-900 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-200"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => onKeywordChange("")}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute inset-y-0 right-0 grid size-10 place-items-center text-neutral-600 hover:text-neutral-900"
            >
              <X size={12} weight="bold" />
            </button>
          )}
        </div>

        <label className="flex shrink-0 cursor-pointer select-none items-center gap-2 text-sm text-neutral-700">
          <input
            id="transcript-auto-scroll"
            name="autoScroll"
            type="checkbox"
            checked={autoScroll}
            onChange={(e) => onAutoScrollChange(e.target.checked)}
            className="size-4 cursor-pointer accent-primary-700"
          />
          <span>Tự động cuộn</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs leading-[18px] text-neutral-600">
          <strong className="text-neutral-900 font-mono tabular-nums font-semibold">
            {totalSegments}
          </strong>{" "}
          đoạn <span className="text-neutral-300 mx-1">|</span>{" "}
          <strong className="text-neutral-900 font-mono tabular-nums font-semibold">
            {totalWords.toLocaleString("vi-VN")}
          </strong>{" "}
          từ
          {editedCount !== undefined && editedCount > 0 && (
            <>
              <span className="text-neutral-300 mx-1">|</span>{" "}
              <strong className="text-amber-700 font-mono tabular-nums font-semibold">
                {editedCount}
              </strong>{" "}
              đã sửa
            </>
          )}
        </span>

        <span className={`text-xs font-semibold px-2 py-1 rounded-lg border  ${badgeClass}`}>
          {resolvedLabel}
        </span>
      </div>
    </div>
  );
}
