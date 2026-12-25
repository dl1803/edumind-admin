"use client";

import { useRef, useState, useEffect } from "react";
import { Warning, X, PauseCircle } from "@phosphor-icons/react";
import { Instructor } from "@/types/instructor.types";
import { Button } from "@/components/ui/Button";

interface PauseInstructorModalProps {
  instructor: Instructor | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (instructor: Instructor) => void;
  isPending?: boolean;
}

export function PauseInstructorModal({
  instructor,
  isOpen,
  onClose,
  onConfirm,
  isPending = false,
}: PauseInstructorModalProps) {
  const [hasConfirmed, setHasConfirmed] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setHasConfirmed(true);
    }
  }, [isOpen]);

  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isPending]);

  if (!isOpen || !instructor) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="pause-instructor-title"
      onCancel={(event) => event.preventDefault()}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
      className="fixed inset-0 !m-0 h-full max-h-full w-full max-w-full items-center justify-center bg-transparent p-4 backdrop:bg-black/40 open:flex"
    >
      <div className="max-h-full w-full max-w-[480px] space-y-5 overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 text-sm leading-[22px] text-neutral-700 shadow-[0_12px_32px_rgba(0,0,0,0.16)] motion-safe:animate-[admin-dialog_150ms_ease-out] sm:p-6">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-warning-100 text-warning-700">
            <Warning size={20} aria-hidden="true" />
          </div>
          <h2 id="pause-instructor-title" className="flex-1 self-center text-lg font-semibold leading-[26px] text-neutral-900">
            Xác nhận tạm dừng cộng tác
          </h2>
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100 disabled:opacity-50"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <p>
            Giảng viên <strong className="font-semibold text-neutral-900 [overflow-wrap:anywhere]">{instructor.fullName}</strong>{" "}
            {instructor.hasCourseCount === false ? "chưa có thông tin về số khóa học phụ trách." : (
              <>đang phụ trách <strong className="font-semibold tabular-nums">{instructor.courseCount}</strong> khóa học.</>
            )}
          </p>
          <p className="rounded-lg bg-warning-100 p-3 text-neutral-900">
            Khi tạm dừng cộng tác, bạn không thể phân công giảng viên này cho khóa học mới.
            Các khóa học hiện tại vẫn hoạt động bình thường.
          </p>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={hasConfirmed}
              onChange={(e) => setHasConfirmed(e.target.checked)}
              className="mt-1 size-4 shrink-0 cursor-pointer accent-primary-700"
            />
            Tôi đã kiểm tra kế hoạch bàn giao và xác nhận tạm dừng hồ sơ này.
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-neutral-200 pt-4">
          <Button
            variant="outlined"
            size="sm"
            disabled={isPending}
            onClick={onClose}
            className="h-10 rounded-lg border-neutral-300 text-neutral-900 hover:bg-neutral-50"
          >
            Hủy bỏ
          </Button>
          <button
            type="button"
            disabled={!hasConfirmed || isPending}
            onClick={() => onConfirm(instructor)}
            className="flex h-10 items-center gap-2 rounded-lg bg-warning-700 px-4 font-medium leading-5 text-white enabled:hover:brightness-90 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-600"
          >
            <PauseCircle size={16} />
            <span>{isPending ? "Đang xử lý..." : "Xác nhận tạm dừng"}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
