"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Cpu, DotsThreeVertical, Trash } from "@phosphor-icons/react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { usePipelineActions } from "@/hooks/usePipelineActions";
import type { VideoListItem } from "@/types/video.types";

interface VideoActionMenuProps {
  video: VideoListItem;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  dropUp?: boolean;
}

export function VideoActionMenu({
  video,
  isOpen: controlledIsOpen,
  onOpenChange,
  dropUp = false,
}: VideoActionMenuProps) {
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : uncontrolledIsOpen;
  const menuRef = useRef<HTMLDivElement>(null);
  const { remove } = usePipelineActions(video.videoId);

  const handleClose = useCallback(() => {
    if (!isControlled) {
      setUncontrolledIsOpen(false);
    }
    onOpenChange?.(false);
  }, [isControlled, onOpenChange]);

  const setIsOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const nextVal = typeof next === "function" ? next(isOpen) : next;
    if (!isControlled) {
      setUncontrolledIsOpen(nextVal);
    }
    onOpenChange?.(nextVal);
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        handleClose();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        menuRef.current?.querySelector("button")?.focus();
        handleClose();
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleClose]);

  return (
    <div className="relative grid size-10 place-items-center text-left" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`grid size-10 place-items-center rounded-lg transition-colors focus-visible:outline-primary-700 ${
          isOpen
            ? "text-primary-700 bg-primary-100 ring-2 ring-primary-300"
            : "text-neutral-600 hover:text-primary-700 hover:bg-primary-50"
        }`}
        title="Tùy chọn thao tác"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <DotsThreeVertical size={20} weight="bold" />
      </button>

      {isOpen && (
        <div
          className={`absolute right-0 ${
            dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } w-48 bg-white rounded-xl shadow-lg border border-neutral-200 ring-1 ring-black/5 p-1 z-50 text-sm space-y-0.5 text-left animate-in fade-in zoom-in-95 duration-100`}
        >
          <Link
            href={`/videos/pipeline?videoId=${encodeURIComponent(video.videoId)}`}
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-neutral-700 hover:bg-primary-50 hover:text-primary-800 font-medium transition"
          >
            <Cpu size={14} className="text-primary-600" />
            <span>Xem tiến trình</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setIsDeleteOpen(true);
            }}
            className="flex w-full items-center gap-2 px-3 py-2 rounded-lg text-rose-700 hover:bg-rose-50 font-medium transition cursor-pointer"
          >
            <Trash size={14} className="text-rose-600" />
            <span>Xóa video</span>
          </button>
        </div>
      )}

      <ConfirmDialog
        open={isDeleteOpen}
        title="Xóa video bài học?"
        description="Bản ghi video và tệp lưu trữ liên quan sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác."
        confirmLabel="Xóa video"
        cancelLabel="Hủy"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          remove.mutate(undefined, {
            onSettled: () => setIsDeleteOpen(false),
          })
        }
        onClose={() => setIsDeleteOpen(false)}
      />
    </div>
  );
}
