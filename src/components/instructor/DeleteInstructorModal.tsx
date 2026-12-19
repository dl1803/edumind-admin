"use client";

import { useRef, useEffect } from "react";
import { Warning, X, Trash, ShieldWarning } from "@phosphor-icons/react";
import { Instructor } from "@/types/instructor.types";
import { Button } from "@/components/ui/Button";

interface DeleteInstructorModalProps {
  instructor: Instructor | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (instructor: Instructor) => void;
  isDeleting?: boolean;
}

export function DeleteInstructorModal({
  instructor,
  isOpen,
  onClose,
  onConfirm,
  isDeleting = false,
}: DeleteInstructorModalProps) {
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
      if (e.key === "Escape" && !isDeleting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isDeleting]);

  if (!isOpen || !instructor) return null;

  const hasCourses = instructor.hasCourseCount === false || instructor.courseCount !== 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-instructor-title"
      onCancel={(event) => event.preventDefault()}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onClose();
      }}
      className="fixed inset-0 !m-0 h-full max-h-full w-full max-w-full items-center justify-center bg-transparent p-4 backdrop:bg-black/40 open:flex"
    >
      <div className="max-h-full w-full max-w-[480px] space-y-5 overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 text-sm leading-[22px] text-neutral-700 shadow-[0_12px_32px_rgba(0,0,0,0.16)] motion-safe:animate-[admin-dialog_150ms_ease-out] sm:p-6">
        <div className="flex items-start gap-3">
          <div className={`grid size-10 shrink-0 place-items-center rounded-xl ${hasCourses ? "bg-warning-100 text-warning-700" : "bg-error-100 text-error-700"}`}>
            {hasCourses ? <ShieldWarning size={20} aria-hidden="true" /> : <Trash size={20} aria-hidden="true" />}
          </div>
          <h2 id="delete-instructor-title" className="flex-1 self-center text-lg font-semibold leading-[26px] text-neutral-900">
            {hasCourses ? "Không thể xóa giảng viên" : "Xác nhận xóa giảng viên?"}
          </h2>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100 disabled:opacity-50"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {instructor.hasCourseCount === false ? (
          <p>Chưa xác định được số khóa học giảng viên đang phụ trách.</p>
        ) : hasCourses ? (
          <div className="space-y-3">
            <p className="rounded-lg bg-warning-100 p-3 text-neutral-900">
              Giảng viên <strong className="font-semibold [overflow-wrap:anywhere]">{instructor.fullName}</strong>{" "}
              đang phụ trách <strong className="font-semibold tabular-nums">{instructor.courseCount}</strong> khóa học.
            </p>
            <p>Hãy chuyển giao các khóa học cho giảng viên khác trước khi xóa hồ sơ này.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p>
              Bạn có chắc chắn muốn xóa hồ sơ của giảng viên{" "}
              <strong className="font-semibold text-neutral-900 [overflow-wrap:anywhere]">{instructor.fullName}</strong>?
            </p>
            <div className="flex items-start gap-2 rounded-lg bg-error-100 p-3 text-error-700">
              <Warning size={20} className="shrink-0" aria-hidden="true" />
              <span>Bạn không thể khôi phục hồ sơ sau khi xóa.</span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-neutral-200 pt-4">
          <Button
            variant="outlined"
            size="sm"
            disabled={isDeleting}
            onClick={onClose}
            className="h-10 rounded-lg border-neutral-300 text-neutral-900 hover:bg-neutral-50"
          >
            {hasCourses ? "Đã hiểu" : "Hủy bỏ"}
          </Button>
          {!hasCourses && (
            <Button
              variant="destructive"
              size="sm"
              loading={isDeleting}
              onClick={() => onConfirm(instructor)}
              className="h-10 gap-2 rounded-lg bg-error-700"
            >
              <Trash size={16} />
              <span>Xóa hồ sơ</span>
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
