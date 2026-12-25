"use client";

import { ChangeEvent, DragEvent, KeyboardEvent, useRef, useState } from "react";
import { FilmStrip, CloudArrowUp, WarningCircle, X } from "@phosphor-icons/react";
import { cn, formatFileSize } from "@/lib/utils";
import { VIDEO_ACCEPT_ATTRIBUTE } from "@/lib/uploadConstraints";

interface UploadDropzoneProps {
  file: File | null;
  error?: string | null;
  disabled?: boolean;
  onFileSelect: (file: File | null) => void;
}

export function UploadDropzone({ file, error, disabled = false, onFileSelect }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) onFileSelect(dropped);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (selected) onFileSelect(selected);
  };

  return (
    <div className="space-y-2">
      <input
        id="video-file-input"
        name="videoFile"
        ref={inputRef}
        type="file"
        accept={VIDEO_ACCEPT_ATTRIBUTE}
        className="hidden"
        onChange={handleInputChange}
        tabIndex={-1}
      />
      {file ? (
        <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
          <div className="flex items-center justify-between gap-2 text-sm">
            <div className="grid min-w-0 flex-1 grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-2 gap-y-1">
              <FilmStrip size={16} weight="fill" className="text-primary-600 shrink-0" />
              <span className="min-w-0 font-medium text-neutral-900 [overflow-wrap:anywhere]">{file.name}</span>
              <span className="col-start-2 text-xs tabular-nums text-neutral-600">{formatFileSize(file.size)}</span>
            </div>
            {!disabled && (
              <button
                type="button"
                onClick={() => onFileSelect(null)}
                aria-label="Bỏ file đã chọn"
                className="grid size-10 shrink-0 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-200"
                title="Bỏ file"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          aria-label="Chọn file video để tải lên"
          onClick={openPicker}
          onKeyDown={handleKeyDown}
          onDragOver={handleDragOver}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex min-h-56 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-neutral-50 p-6 text-center transition hover:bg-primary-50 focus-visible:outline-primary-700",
            isDragging
              ? "scale-[1.01] border-primary-500 bg-primary-50/70"
              : "border-primary-300 hover:border-primary-500",
            error && "border-error-600 bg-rose-50/20",
            disabled && "cursor-not-allowed opacity-60"
          )}
        >
          <div className="mb-3 text-primary-700">
            <CloudArrowUp size={24} weight="bold" />
          </div>
          <p className="text-base font-semibold text-neutral-900">
            Kéo thả video vào đây
          </p>
          <p className="mt-1 text-sm text-neutral-600">hoặc chọn tệp từ máy tính</p>
          <span className="mt-3 inline-flex h-10 items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium">Chọn tệp</span>
          <p className="mt-3 text-xs text-neutral-600">
            MP4, MOV, AVI, MKV, WEBM · Tối đa 5 GB
          </p>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-1.5 text-xs font-medium text-red-600">
          <WarningCircle size={14} weight="fill" className="shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
